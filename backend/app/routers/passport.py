import json
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    HelpRequest,
    KnowledgePost,
    MicroPodSession,
    Report,
    TaskCompletion,
    User,
    VolunteerBadge,
    VolunteerProfile,
    VolunteerSkillClaim,
    utcnow,
)
from app.services.ai_engine import get_badge_recommendations_and_growth_advice
from app.services.audit import log_audit
from app.services.auth import get_current_user


router = APIRouter(prefix="/api/v1", tags=["passport"])


class UpdatePassportRequest(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None
    focus_area: Optional[str] = None
    broad_region: Optional[str] = None
    languages: Optional[List[str]] = None
    visibility: Optional[str] = None  # public | private
    show_location: Optional[bool] = None
    show_contact_verified: Optional[bool] = None
    show_organization: Optional[bool] = None
    show_stats: Optional[bool] = None
    explicit_publish_consent: Optional[bool] = None


def _compute_contribution_stats(db: Session, user_id: str) -> Dict[str, Any]:
    confirmed = (
        db.query(TaskCompletion)
        .filter(
            TaskCompletion.volunteer_id == user_id,
            TaskCompletion.completion_status == "CONFIRMED",
            TaskCompletion.is_disputed.is_(False),
            TaskCompletion.is_reversed.is_(False),
        )
        .all()
    )
    cat_counts: Dict[str, int] = {}
    est_minutes = 0
    for tc in confirmed:
        est_minutes += tc.estimated_minutes or 0
        req = db.get(HelpRequest, tc.request_id)
        if req:
            cat_counts[req.category] = cat_counts.get(req.category, 0) + 1

    hosted_pods = (
        db.query(MicroPodSession)
        .filter(
            MicroPodSession.host_user_id == user_id,
            MicroPodSession.status == "COMPLETED",
            MicroPodSession.host_confirmed.is_(True),
            MicroPodSession.participant_confirmed.is_(True),
        )
        .count()
    )
    approved_posts = (
        db.query(KnowledgePost)
        .filter(
            KnowledgePost.author_user_id == user_id,
            KnowledgePost.moderator_approved.is_(True),
            KnowledgePost.privacy_reviewed.is_(True),
        )
        .count()
    )

    return {
        "confirmed_tasks": len(confirmed),
        "category_counts": cat_counts,
        "hosted_micro_pods": hosted_pods,
        "approved_knowledge_posts": approved_posts,
        "estimated_service_hours": round(est_minutes / 60.0, 1),
        "estimated_hours_note": "Estimated from confirmed session durations; not a billed time log.",
    }


def _compute_four_trust_dimensions(db: Session, user: User, stats: Dict[str, Any], claims: List[VolunteerSkillClaim]) -> Dict[str, Any]:
    """Section 3.2: Four separate trust dimensions — NEVER collapse into one opaque score."""
    identity_labels = []
    if user.email_verified_at:
        identity_labels.append("Email verified")
    if user.phone_verified_at:
        identity_labels.append("Phone verified")
    if user.organization and user.organization.status == "APPROVED":
        identity_labels.append(f"Organization affiliated ({user.organization.name})")
    if user.identity_checked_at:
        identity_labels.append("Identity checked")

    skill_counts: Dict[str, int] = {}
    for c in claims:
        skill_counts[c.status] = skill_counts.get(c.status, 0) + 1

    service_labels = []
    if stats["confirmed_tasks"] > 0:
        service_labels.append(f"{stats['confirmed_tasks']} requester-confirmed tasks")
    if stats["hosted_micro_pods"] > 0:
        service_labels.append(f"{stats['hosted_micro_pods']} hosted Micro-Pods")
    if stats["approved_knowledge_posts"] > 0:
        service_labels.append(f"{stats['approved_knowledge_posts']} approved knowledge contributions")

    has_unresolved_safety = (
        db.query(Report)
        .filter(
            Report.target_type == "user",
            Report.target_id == user.id,
            Report.category == "SAFETY",
            Report.status.in_(["OPEN", "IN_REVIEW"]),
        )
        .first()
        is not None
    )
    # Section 3.2: Show only positive, policy-approved status; never publish private risk scores or unproven allegations
    conduct_label = "No substantiated safety findings" if not has_unresolved_safety else "Account standing under review"

    return {
        "identity_assurance": {
            "labels": identity_labels or ["Unverified account"],
            "note": "Contact details are never exposed publicly.",
        },
        "skill_assurance": {
            "breakdown": skill_counts,
            "note": "Self-declared, AI-assisted, practical demonstrated, and partner-verified are kept distinct.",
        },
        "service_assurance": {
            "labels": service_labels or ["No confirmed tasks yet"],
            "note": "Counts include only requester- or partner-confirmed contributions.",
        },
        "conduct_and_safety": {
            "status_label": conduct_label,
            "note": "Private risk scores and unproven allegations are never published.",
        },
    }


def _serialize_skill_public(claim: VolunteerSkillClaim) -> Dict[str, Any]:
    return {
        "id": claim.id,
        "skill_slug": claim.skill.slug,
        "skill_name": claim.skill.name,
        "skill_name_bn": claim.skill.name_bn,
        "category": claim.skill.category,
        "status": claim.status,
        "claimed_level": claim.claimed_level,
        "verified_org_name": claim.verified_org_name,
        "rubric_version": claim.skill.rubric_version,
        "assessed_at": claim.assessed_at.isoformat() if claim.assessed_at else None,
        "is_regulated": claim.skill.is_regulated,
    }


def _serialize_badge_public(vb: VolunteerBadge) -> Dict[str, Any]:
    return {
        "id": vb.id,
        "badge_slug": vb.badge_slug,
        "name": vb.definition.name,
        "name_bn": vb.definition.name_bn,
        "family": vb.definition.family,
        "criteria_summary": vb.definition.criteria_text,
        "criteria_summary_bn": vb.definition.criteria_text_bn,
        "criteria_version": vb.criteria_version,
        "issuer": vb.definition.issuer_name,
        "awarded_at": vb.awarded_at.isoformat(),
        "status": vb.credential.status if vb.credential else vb.status,
        "credential_id": vb.credential.id if vb.credential else None,
    }


@router.get("/me/passport")
def get_my_passport(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = current_user.profile
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Volunteer profile not found for this role")

    claims = (
        db.query(VolunteerSkillClaim)
        .filter(VolunteerSkillClaim.user_id == current_user.id)
        .order_by(VolunteerSkillClaim.created_at.desc())
        .all()
    )
    badges = (
        db.query(VolunteerBadge)
        .filter(VolunteerBadge.user_id == current_user.id)
        .order_by(VolunteerBadge.awarded_at.desc())
        .all()
    )
    stats = _compute_contribution_stats(db, current_user.id)
    trust_dimensions = _compute_four_trust_dimensions(db, current_user, stats, claims)
    advisory = get_badge_recommendations_and_growth_advice(db, current_user.id)

    return {
        "profile": {
            "user_id": current_user.id,
            "public_slug": profile.public_slug,
            "display_name": profile.display_name,
            "bio": profile.bio,
            "focus_area": profile.focus_area,
            "broad_region": profile.broad_region,
            "languages": json.loads(profile.languages_json or "[]"),
            "visibility": profile.visibility,
            "show_location": profile.show_location,
            "show_contact_verified": profile.show_contact_verified,
            "show_organization": profile.show_organization,
            "show_stats": profile.show_stats,
            "consent_published_at": profile.consent_published_at.isoformat() if profile.consent_published_at else None,
            "organization_name": current_user.organization.name if current_user.organization else None,
        },
        "trust_dimensions": trust_dimensions,
        "contribution_stats": stats,
        "skills": [
            {
                **_serialize_skill_public(c),
                "description": c.description,
                "visibility": c.visibility,
                "evidence_count": len(c.evidence_assets),
                "assessment_count": len(c.assessments),
            }
            for c in claims
        ],
        "badges": [
            {
                **_serialize_badge_public(vb),
                "visibility": vb.visibility,
                "evidence_summary": json.loads(vb.evidence_summary_json or "{}"),
            }
            for vb in badges
        ],
        "advisory": advisory,
    }


@router.patch("/me/passport")
def update_my_passport(
    body: UpdatePassportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = current_user.profile
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Volunteer profile not found")

    before = {
        "visibility": profile.visibility,
        "show_location": profile.show_location,
        "display_name": profile.display_name,
    }

    if body.display_name is not None:
        profile.display_name = body.display_name.strip()
    if body.bio is not None:
        profile.bio = body.bio.strip()
    if body.focus_area is not None:
        profile.focus_area = body.focus_area.strip()
    if body.broad_region is not None:
        profile.broad_region = body.broad_region.strip()
    if body.languages is not None:
        profile.languages_json = json.dumps(body.languages)
    if body.show_location is not None:
        profile.show_location = body.show_location
    if body.show_contact_verified is not None:
        profile.show_contact_verified = body.show_contact_verified
    if body.show_organization is not None:
        profile.show_organization = body.show_organization
    if body.show_stats is not None:
        profile.show_stats = body.show_stats

    if body.visibility is not None:
        if body.visibility not in ("public", "private"):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="visibility must be 'public' or 'private'")
        if body.visibility == "public" and not profile.consent_published_at and not body.explicit_publish_consent:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Explicit consent is required before publishing a volunteer passport publicly",
            )
        profile.visibility = body.visibility
        if body.visibility == "public" and not profile.consent_published_at:
            profile.consent_published_at = utcnow()

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action="PASSPORT_UPDATED",
        target_type="volunteer_profile",
        target_id=current_user.id,
        before=before,
        after={"visibility": profile.visibility, "show_location": profile.show_location},
    )
    db.commit()
    return get_my_passport(current_user=current_user, db=db)


@router.get("/volunteers/{slug}")
def get_public_volunteer_passport(slug: str, db: Session = Depends(get_db)):
    """
    Public Volunteer Passport endpoint (Section 4.1 & 12.1).
    Strict DTO allowlist: NEVER returns email, phone, NID, requester info, or private evidence.
    """
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.public_slug == slug).first()
    if not profile or profile.visibility != "public":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Public volunteer passport not found")

    user = profile.user
    public_claims = (
        db.query(VolunteerSkillClaim)
        .filter(
            VolunteerSkillClaim.user_id == user.id,
            VolunteerSkillClaim.visibility == "public",
        )
        .order_by(VolunteerSkillClaim.created_at.desc())
        .all()
    )
    public_badges = (
        db.query(VolunteerBadge)
        .filter(
            VolunteerBadge.user_id == user.id,
            VolunteerBadge.visibility == "public",
            VolunteerBadge.status == "ACTIVE",
        )
        .order_by(VolunteerBadge.awarded_at.desc())
        .all()
    )

    stats = _compute_contribution_stats(db, user.id)
    trust_dimensions = _compute_four_trust_dimensions(db, user, stats, public_claims)

    # Filter identity assurance labels according to volunteer opt-in toggles
    filtered_identity = []
    if profile.show_contact_verified:
        if user.email_verified_at:
            filtered_identity.append("Email verified")
        if user.phone_verified_at:
            filtered_identity.append("Phone verified")
    if profile.show_organization and user.organization and user.organization.status == "APPROVED":
        filtered_identity.append(f"Organization affiliated ({user.organization.name})")
    trust_dimensions["identity_assurance"]["labels"] = filtered_identity or ["Opted out of public identity indicators"]

    return {
        "public_slug": profile.public_slug,
        "display_name": profile.display_name,
        "bio": profile.bio,
        "focus_area": profile.focus_area,
        "broad_region": profile.broad_region if profile.show_location else None,
        "languages": json.loads(profile.languages_json or "[]"),
        "trust_dimensions": trust_dimensions,
        "contribution_stats": stats if profile.show_stats else None,
        "skills": [_serialize_skill_public(c) for c in public_claims],
        "badges": [_serialize_badge_public(vb) for vb in public_badges],
        "privacy_notice": "Public view shows opt-in summary fields only. Private evidence, contact data, and requester identities are excluded.",
    }
