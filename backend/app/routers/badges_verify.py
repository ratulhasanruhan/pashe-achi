import json
from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import BadgeDefinition, Credential, User, VolunteerBadge, utcnow
from app.services.auth import get_current_user
from app.services.badge_engine import evaluate_rule_for_volunteer
from app.services.crypto import key_manager, verify_signed_credential


router = APIRouter(tags=["badges-and-verification"])


class ToggleBadgeVisibilityRequest(BaseModel):
    visibility: str  # public | private


class VerifyPayloadRequest(BaseModel):
    signed_payload: str


@router.get("/.well-known/jwks.json")
def public_jwks():
    """Public issuer verification key discovery (Section 7.5)."""
    return key_manager.get_jwks()


@router.get("/api/v1/badges")
def list_public_badges(db: Session = Depends(get_db)):
    defs = (
        db.query(BadgeDefinition)
        .filter(BadgeDefinition.active.is_(True))
        .order_by(BadgeDefinition.slug.asc())
        .all()
    )
    return {
        "badges": [
            {
                "id": b.id,
                "slug": b.slug,
                "name": b.name,
                "name_bn": b.name_bn,
                "family": b.family,
                "description": b.description,
                "description_bn": b.description_bn,
                "criteria_text": b.criteria_text,
                "criteria_text_bn": b.criteria_text_bn,
                "criteria_json": json.loads(b.criteria_json),
                "rule_version": b.rule_version,
                "issuer": b.issuer_name,
                "expires_after_days": b.expires_after_days,
                "appeal_policy": "Volunteers can appeal disputed assessments or task records through their dashboard.",
            }
            for b in defs
        ]
    }


@router.get("/api/v1/me/badges")
def list_my_badges(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    active_defs = db.query(BadgeDefinition).filter(BadgeDefinition.active.is_(True)).all()
    earned = (
        db.query(VolunteerBadge)
        .filter(VolunteerBadge.user_id == current_user.id)
        .order_by(VolunteerBadge.awarded_at.desc())
        .all()
    )
    earned_by_slug = {vb.badge_slug: vb for vb in earned}

    catalogue = []
    for bdef in active_defs:
        vb = earned_by_slug.get(bdef.slug)
        eligible, progress = evaluate_rule_for_volunteer(db, current_user.id, bdef)
        catalogue.append(
            {
                "badge_definition_id": bdef.id,
                "slug": bdef.slug,
                "name": bdef.name,
                "name_bn": bdef.name_bn,
                "family": bdef.family,
                "description": bdef.description,
                "description_bn": bdef.description_bn,
                "criteria_text": bdef.criteria_text,
                "criteria_text_bn": bdef.criteria_text_bn,
                "rule_version": vb.criteria_version if vb else bdef.rule_version,
                "issuer": bdef.issuer_name,
                "earned": vb is not None,
                "eligible_now": eligible,
                "progress": progress,
                "volunteer_badge_id": vb.id if vb else None,
                "awarded_at": vb.awarded_at.isoformat() if vb else None,
                "status": vb.credential.status if (vb and vb.credential) else (vb.status if vb else "NOT_EARNED"),
                "visibility": vb.visibility if vb else "public",
                "credential_id": vb.credential.id if (vb and vb.credential) else None,
            }
        )

    return {"badges": catalogue}


@router.get("/api/v1/badges/award/{volunteer_badge_id}")
def get_badge_award_detail(
    volunteer_badge_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vb = db.get(VolunteerBadge, volunteer_badge_id)
    if not vb:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Badge award not found")
    if vb.user_id != current_user.id and current_user.role not in ("admin", "reviewer"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this badge award")

    cred = vb.credential
    return {
        "volunteer_badge_id": vb.id,
        "badge_slug": vb.badge_slug,
        "name": vb.definition.name,
        "name_bn": vb.definition.name_bn,
        "family": vb.definition.family,
        "description": vb.definition.description,
        "criteria_text": vb.definition.criteria_text,
        "criteria_version": vb.criteria_version,
        "issuer": vb.definition.issuer_name,
        "awarded_at": vb.awarded_at.isoformat(),
        "status": cred.status if cred else vb.status,
        "visibility": vb.visibility,
        "evidence_summary": json.loads(vb.evidence_summary_json or "{}"),
        "credential": {
            "id": cred.id,
            "verify_url": f"{settings.credential_verify_base_url.rstrip('/')}/{cred.id}",
            "proof_format": cred.proof_format,
            "key_id": cred.key_id,
            "status": cred.status,
            "issued_at": cred.issued_at.isoformat(),
            "signed_payload": cred.signed_payload,
            "credential_json": json.loads(cred.credential_json),
        }
        if cred
        else None,
    }


@router.patch("/api/v1/me/badges/{volunteer_badge_id}")
def toggle_badge_visibility(
    volunteer_badge_id: str,
    body: ToggleBadgeVisibilityRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    vb = db.get(VolunteerBadge, volunteer_badge_id)
    if not vb:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Badge award not found")
    if vb.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the badge owner can change visibility")
    if body.visibility not in ("public", "private"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="visibility must be 'public' or 'private'")
    vb.visibility = body.visibility
    db.commit()
    return {"id": vb.id, "visibility": vb.visibility}


@router.get("/api/v1/verify/{credential_id}")
def verify_public_credential(credential_id: str, db: Session = Depends(get_db)):
    """
    Public Credential Verification endpoint (Section 7.3 & 10.3).
    No login required. Verifies Ed25519 cryptographic proof, issuer key, expiry, and live status.
    Fails closed if proof cannot be verified. Never exposes private evidence or contact details.
    """
    cred = db.get(Credential, credential_id)
    if not cred:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Credential not found")

    crypto_result = verify_signed_credential(cred.signed_payload)
    proof_valid = bool(crypto_result["proof_valid"])

    effective_status = cred.status
    if cred.expires_at is not None:
        exp = cred.expires_at if cred.expires_at.tzinfo else cred.expires_at.replace(tzinfo=timezone.utc)
        if utcnow() > exp and effective_status == "ACTIVE":
            effective_status = "EXPIRED"

    vb = cred.volunteer_badge
    bdef = vb.definition
    vc_payload = json.loads(cred.credential_json)
    recipient_name = vc_payload.get("credentialSubject", {}).get("name", "Volunteer")
    recipient_slug = vc_payload.get("credentialSubject", {}).get("id", "").split("/v/")[-1]

    status_messages = {
        "ACTIVE": "Credential is active and cryptographically verified." if proof_valid else "Cryptographic proof check failed.",
        "SUSPENDED": "This credential is currently suspended pending review.",
        "REVOKED": "This credential has been revoked by the issuer and is no longer valid.",
        "EXPIRED": "This credential has passed its validity period.",
    }

    overall_valid = proof_valid and effective_status == "ACTIVE"

    return {
        "credential_id": cred.id,
        "valid": overall_valid,
        "proof_valid": proof_valid,
        "proof_error": crypto_result["error"],
        "status": effective_status,
        "status_message": status_messages.get(effective_status, "Unknown status"),
        "achievement": bdef.name,
        "achievement_bn": bdef.name_bn,
        "badge_slug": bdef.slug,
        "criteria_narrative": bdef.criteria_text,
        "criteria_version": vb.criteria_version,
        "recipient": {
            "display_name": recipient_name,
            "public_slug": recipient_slug,
        },
        "issuer": {
            "name": settings.issuer_name,
            "id": cred.issuer_id,
            "key_id": cred.key_id,
            "jwks_url": f"{settings.api_base_url.rstrip('/')}/.well-known/jwks.json",
        },
        "proof_format": cred.proof_format,
        "standard_alignment": "Open Badges 3.0 / W3C Verifiable Credentials 2.0 (prototype aligned)",
        "issued_at": cred.issued_at.isoformat(),
        "expires_at": cred.expires_at.isoformat() if cred.expires_at else None,
        "signed_payload": cred.signed_payload,
        "credential_json": vc_payload,
    }


@router.post("/api/v1/verify/payload")
def verify_raw_jws_payload(body: VerifyPayloadRequest):
    """
    Independent tamper-detection verifier: accepts any compact EdDSA JWS string
    and verifies its Ed25519 signature against PasheAchi's published JWKS keys.
    Fails closed if even a single byte of the payload or signature was altered.
    """
    result = verify_signed_credential(body.signed_payload.strip())
    return {
        "proof_valid": result["proof_valid"],
        "key_id": result["key_id"],
        "error": result["error"],
        "verified_payload": result["payload"] if result["proof_valid"] else None,
    }
