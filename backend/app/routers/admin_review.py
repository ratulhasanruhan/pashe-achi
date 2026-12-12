import json
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AuditLog,
    BadgeDefinition,
    Credential,
    CredentialStatusEvent,
    OrganizationVerification,
    Report,
    SkillAssessment,
    User,
    VolunteerSkillClaim,
    utcnow,
)
from app.services.ai_engine import detect_interaction_anomalies
from app.services.audit import log_audit
from app.services.auth import require_roles
from app.services.badge_engine import (
    evaluate_and_award_badges_for_user,
    evaluate_rule_for_volunteer,
)


router = APIRouter(prefix="/api/v1", tags=["reviewer-partner-admin"])


class ReviewerDecisionBody(BaseModel):
    decision: str  # APPROVE_PRACTICAL | MORE_EVIDENCE | REJECT
    reason_code: str
    note: str = ""


class ResolveAppealBody(BaseModel):
    status: str  # RESOLVED | DISMISSED
    resolution_note: str


class PartnerVerifyBody(BaseModel):
    claim_id: str
    evidence_ref: str = ""
    note: str = ""


class EvaluateBadgesBody(BaseModel):
    user_id: Optional[str] = None


class CredentialStatusBody(BaseModel):
    reason_code: str
    internal_note: str = ""


class CreateBadgeVersionBody(BaseModel):
    slug: str
    name: str
    name_bn: str = ""
    family: str
    description: str
    description_bn: str = ""
    criteria_text: str
    criteria_text_bn: str = ""
    criteria_json: Dict[str, Any]
    rule_version: str
    expires_after_days: Optional[int] = None


class PreviewBadgeRuleBody(BaseModel):
    criteria_json: Dict[str, Any]
    rule_version: str = "preview"


# --- Reviewer / Moderator Console (Section 13.1 & 13.2) ---

@router.get("/reviewer/queue")
def get_reviewer_queue(
    current_user: User = Depends(require_roles("reviewer", "admin")),
    db: Session = Depends(get_db),
):
    pending_assessments = (
        db.query(SkillAssessment)
        .filter(SkillAssessment.status == "REVIEW_REQUIRED")
        .order_by(SkillAssessment.created_at.desc())
        .all()
    )
    open_appeals = (
        db.query(Report)
        .filter(Report.category == "APPEAL", Report.status.in_(["OPEN", "IN_REVIEW"]))
        .order_by(Report.created_at.desc())
        .all()
    )
    anomalies = detect_interaction_anomalies(db)

    return {
        "assessments": [
            {
                "assessment_id": a.id,
                "claim_id": a.claim_id,
                "volunteer_id": a.claim.user_id,
                "volunteer_name": a.claim.user.profile.display_name if a.claim.user.profile else a.claim.user.email,
                "skill_name": a.claim.skill.name,
                "skill_slug": a.claim.skill.slug,
                "category": a.claim.skill.category,
                "is_regulated": a.claim.skill.is_regulated,
                "rubric_version": a.rubric_version,
                "outcome": a.outcome,
                "criteria": json.loads(a.criteria_json or "[]"),
                "missing_evidence": json.loads(a.missing_evidence_json or "[]"),
                "inconsistencies": json.loads(a.inconsistencies_json or "[]"),
                "human_review_required": a.human_review_required,
                "evidence": [
                    {
                        "id": ev.id,
                        "original_filename": ev.original_filename,
                        "evidence_kind": ev.evidence_kind,
                        "extracted_text": ev.extracted_text[:600],
                    }
                    for ev in a.claim.evidence_assets
                ],
                "created_at": a.created_at.isoformat(),
            }
            for a in pending_assessments
        ],
        "appeals": [
            {
                "id": r.id,
                "reporter_id": r.reporter_id,
                "target_type": r.target_type,
                "target_id": r.target_id,
                "reason": r.reason,
                "additional_evidence_text": r.additional_evidence_text,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in open_appeals
        ],
        "anomaly_flags": anomalies,
    }


@router.post("/reviewer/assessments/{assessment_id}/decision")
def decide_skill_assessment(
    assessment_id: str,
    body: ReviewerDecisionBody,
    current_user: User = Depends(require_roles("reviewer", "admin")),
    db: Session = Depends(get_db),
):
    assessment = db.get(SkillAssessment, assessment_id)
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")

    claim = assessment.claim
    before_status = claim.status
    now = utcnow()

    if body.decision == "APPROVE_PRACTICAL":
        assessment.status = "APPROVED"
        assessment.outcome = "PRACTICAL_DEMONSTRATED"
        claim.status = "PRACTICAL_DEMONSTRATED"
        claim.assessed_at = now
    elif body.decision == "MORE_EVIDENCE":
        assessment.status = "MORE_EVIDENCE"
        assessment.outcome = "MORE_EVIDENCE"
        claim.status = "EVIDENCE_SUBMITTED"
    elif body.decision == "REJECT":
        assessment.status = "REJECTED"
        assessment.outcome = "REJECTED"
        claim.status = "REJECTED"
        claim.assessed_at = now
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid decision")

    assessment.reviewer_id = current_user.id
    assessment.reviewer_reason_code = body.reason_code.strip()
    assessment.reviewer_note = body.note.strip()
    assessment.decided_at = now

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action=f"REVIEWER_DECISION_{body.decision}",
        target_type="skill_assessment",
        target_id=assessment.id,
        before={"claim_status": before_status},
        after={"claim_status": claim.status, "reason_code": body.reason_code, "rubric_version": assessment.rubric_version},
    )

    db.flush()
    newly_awarded = evaluate_and_award_badges_for_user(db, claim.user_id, actor_id=current_user.id)
    db.commit()
    return {
        "assessment_id": assessment.id,
        "decision": body.decision,
        "claim_status": claim.status,
        "newly_awarded_badges": newly_awarded,
    }


@router.post("/reviewer/appeals/{report_id}/resolve")
def resolve_appeal(
    report_id: str,
    body: ResolveAppealBody,
    current_user: User = Depends(require_roles("reviewer", "admin")),
    db: Session = Depends(get_db),
):
    report = db.get(Report, report_id)
    if not report or report.category != "APPEAL":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appeal not found")

    if body.status not in ("RESOLVED", "DISMISSED"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status must be RESOLVED or DISMISSED")

    report.status = body.status
    report.resolution_note = body.resolution_note.strip()
    report.resolved_by = current_user.id
    report.resolved_at = utcnow()

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action=f"APPEAL_{body.status}",
        target_type="report",
        target_id=report.id,
        after={"resolution_note": report.resolution_note},
    )
    db.commit()
    return {"id": report.id, "status": report.status, "resolution_note": report.resolution_note}


# --- P2 Partner Organization Verification (Section 3.1 & 6.2) ---

@router.get("/partner/claims")
def list_partner_eligible_claims(
    current_user: User = Depends(require_roles("org_verifier", "admin")),
    db: Session = Depends(get_db),
):
    org = current_user.organization
    if current_user.role == "org_verifier" and (not org or org.status != "APPROVED"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Approved organization membership required")

    delegated = json.loads(org.delegated_categories_json or "[]") if org else []
    claims = db.query(VolunteerSkillClaim).order_by(VolunteerSkillClaim.created_at.desc()).all()
    filtered = [
        c for c in claims if (current_user.role == "admin" or c.skill.category in delegated)
    ]

    return {
        "organization": {
            "id": org.id,
            "name": org.name,
            "delegated_categories": delegated,
        }
        if org
        else None,
        "claims": [
            {
                "claim_id": c.id,
                "volunteer_name": c.user.profile.display_name if c.user.profile else c.user.email,
                "skill_name": c.skill.name,
                "category": c.skill.category,
                "status": c.status,
                "verified_org_name": c.verified_org_name,
                "evidence_count": len(c.evidence_assets),
            }
            for c in filtered
        ],
    }


@router.post("/partner/verify")
def partner_verify_skill(
    body: PartnerVerifyBody,
    current_user: User = Depends(require_roles("org_verifier", "admin")),
    db: Session = Depends(get_db),
):
    org = current_user.organization
    if not org or org.status != "APPROVED":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only approved organizations can attest skills")

    claim = db.get(VolunteerSkillClaim, body.claim_id)
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill claim not found")

    delegated = json.loads(org.delegated_categories_json or "[]")
    if claim.skill.category not in delegated:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Organization '{org.name}' is not authorized to verify category '{claim.skill.category}'",
        )

    before = claim.status
    now = utcnow()
    claim.status = "PARTNER_VERIFIED"
    claim.verified_org_name = org.name
    claim.assessed_at = now

    ov = OrganizationVerification(
        org_id=org.id,
        user_id=claim.user_id,
        claim_id=claim.id,
        category=claim.skill.category,
        status="VERIFIED",
        evidence_ref=body.evidence_ref.strip() or None,
        reviewer_id=current_user.id,
        note=body.note.strip() or None,
        verified_at=now,
    )
    db.add(ov)

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action="PARTNER_SKILL_VERIFIED",
        target_type="volunteer_skill_claim",
        target_id=claim.id,
        before={"status": before},
        after={"status": "PARTNER_VERIFIED", "organization": org.name},
    )

    db.flush()
    newly_awarded = evaluate_and_award_badges_for_user(db, claim.user_id, actor_id=current_user.id)
    db.commit()
    return {
        "claim_id": claim.id,
        "status": claim.status,
        "verified_org_name": org.name,
        "newly_awarded_badges": newly_awarded,
    }


# --- Admin Badge Engine, Credential Lifecycle & Audit Trail (Section 10 & 13.3) ---

@router.post("/admin/badges/evaluate")
def admin_evaluate_badges(
    body: EvaluateBadgesBody = EvaluateBadgesBody(),
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if body.user_id:
        awarded = evaluate_and_award_badges_for_user(db, body.user_id, actor_id=current_user.id)
        db.commit()
        return {"evaluated_users": 1, "newly_awarded": awarded}

    volunteers = db.query(User).filter(User.role == "volunteer").all()
    all_awarded = []
    for v in volunteers:
        all_awarded.extend(evaluate_and_award_badges_for_user(db, v.id, actor_id=current_user.id))
    db.commit()
    return {"evaluated_users": len(volunteers), "newly_awarded": all_awarded}


@router.post("/admin/badges/preview")
def admin_preview_badge_rule(
    body: PreviewBadgeRuleBody,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """Preview a draft badge rule against existing volunteers before publishing a new version."""
    temp_def = BadgeDefinition(
        slug="PREVIEW",
        name="Preview",
        family="Preview",
        criteria_json=json.dumps(body.criteria_json),
        rule_version=body.rule_version,
    )
    volunteers = db.query(User).filter(User.role == "volunteer").all()
    results = []
    for v in volunteers:
        eligible, summary = evaluate_rule_for_volunteer(db, v.id, temp_def)
        results.append(
            {
                "user_id": v.id,
                "display_name": v.profile.display_name if v.profile else v.email,
                "eligible": eligible,
                "summary": summary,
            }
        )
    return {"preview_results": results}


@router.post("/admin/badges", status_code=status.HTTP_201_CREATED)
def admin_create_badge_version(
    body: CreateBadgeVersionBody,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """Create a new versioned badge definition. Never mutates previously issued historical rule versions."""
    existing = (
        db.query(BadgeDefinition)
        .filter(BadgeDefinition.slug == body.slug, BadgeDefinition.rule_version == body.rule_version)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Badge '{body.slug}' version '{body.rule_version}' already exists; create a new version number",
        )

    # Deactivate older versions of this slug while keeping them intact for historical credentials
    db.query(BadgeDefinition).filter(BadgeDefinition.slug == body.slug, BadgeDefinition.active.is_(True)).update(
        {"active": False}
    )

    bdef = BadgeDefinition(
        slug=body.slug.upper().strip(),
        name=body.name.strip(),
        name_bn=body.name_bn.strip(),
        family=body.family.strip(),
        description=body.description.strip(),
        description_bn=body.description_bn.strip(),
        criteria_text=body.criteria_text.strip(),
        criteria_text_bn=body.criteria_text_bn.strip(),
        criteria_json=json.dumps(body.criteria_json),
        rule_version=body.rule_version.strip(),
        active=True,
        expires_after_days=body.expires_after_days,
    )
    db.add(bdef)
    db.flush()

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action="BADGE_RULE_VERSION_PUBLISHED",
        target_type="badge_definition",
        target_id=bdef.id,
        after={"slug": bdef.slug, "rule_version": bdef.rule_version, "criteria": body.criteria_json},
    )
    db.commit()
    return {"id": bdef.id, "slug": bdef.slug, "rule_version": bdef.rule_version, "active": bdef.active}


def _transition_credential_status(
    db: Session,
    *,
    credential_id: str,
    new_status: str,
    body: CredentialStatusBody,
    actor: User,
) -> dict:
    cred = db.get(Credential, credential_id)
    if not cred:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Credential not found")

    before = cred.status
    cred.status = new_status
    cred.volunteer_badge.status = new_status

    db.add(
        CredentialStatusEvent(
            credential_id=cred.id,
            status=new_status,
            actor_id=actor.id,
            reason_code=body.reason_code.strip(),
            internal_note=body.internal_note.strip() or None,
        )
    )
    log_audit(
        db,
        actor_type="user",
        actor_id=actor.id,
        action=f"CREDENTIAL_{new_status}",
        target_type="credential",
        target_id=cred.id,
        before={"status": before},
        after={"status": new_status, "reason_code": body.reason_code},
    )
    db.commit()
    return {"credential_id": cred.id, "previous_status": before, "status": cred.status, "reason_code": body.reason_code}


@router.post("/admin/credentials/{credential_id}/suspend")
def admin_suspend_credential(
    credential_id: str,
    body: CredentialStatusBody,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return _transition_credential_status(db, credential_id=credential_id, new_status="SUSPENDED", body=body, actor=current_user)


@router.post("/admin/credentials/{credential_id}/revoke")
def admin_revoke_credential(
    credential_id: str,
    body: CredentialStatusBody,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return _transition_credential_status(db, credential_id=credential_id, new_status="REVOKED", body=body, actor=current_user)


@router.post("/admin/credentials/{credential_id}/reactivate")
def admin_reactivate_credential(
    credential_id: str,
    body: CredentialStatusBody,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return _transition_credential_status(db, credential_id=credential_id, new_status="ACTIVE", body=body, actor=current_user)


@router.get("/admin/overview")
def admin_overview(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    creds = db.query(Credential).order_by(Credential.issued_at.desc()).all()
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(50).all()
    badge_defs = db.query(BadgeDefinition).order_by(BadgeDefinition.slug.asc(), BadgeDefinition.created_at.desc()).all()

    return {
        "credentials": [
            {
                "id": c.id,
                "badge_name": c.volunteer_badge.definition.name,
                "badge_slug": c.volunteer_badge.badge_slug,
                "criteria_version": c.volunteer_badge.criteria_version,
                "recipient_name": c.volunteer_badge.definition and json.loads(c.credential_json).get("credentialSubject", {}).get("name"),
                "status": c.status,
                "key_id": c.key_id,
                "issued_at": c.issued_at.isoformat(),
            }
            for c in creds
        ],
        "badge_definitions": [
            {
                "id": b.id,
                "slug": b.slug,
                "name": b.name,
                "family": b.family,
                "rule_version": b.rule_version,
                "active": b.active,
                "criteria_text": b.criteria_text,
                "criteria_json": json.loads(b.criteria_json),
            }
            for b in badge_defs
        ],
        "audit_logs": [
            {
                "id": l.id,
                "actor_type": l.actor_type,
                "actor_id": l.actor_id,
                "action": l.action,
                "target_type": l.target_type,
                "target_id": l.target_id,
                "before": json.loads(l.before_json) if l.before_json else None,
                "after": json.loads(l.after_json) if l.after_json else None,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ],
    }
