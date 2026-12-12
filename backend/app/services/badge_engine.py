import json
from datetime import timedelta
from typing import Any, Dict, List, Tuple

from sqlalchemy.orm import Session

from app.config import settings
from app.models import (
    BadgeDefinition,
    Credential,
    CredentialStatusEvent,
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
from app.services.audit import log_audit
from app.services.crypto import (
    build_open_badge_credential,
    generate_credential_id,
    sign_credential,
)


def _valid_confirmed_tasks(db: Session, user_id: str) -> List[TaskCompletion]:
    """Return distinct, requester-confirmed, non-disputed, non-reversed task completions."""
    rows = (
        db.query(TaskCompletion)
        .filter(
            TaskCompletion.volunteer_id == user_id,
            TaskCompletion.completion_status == "CONFIRMED",
            TaskCompletion.is_disputed.is_(False),
            TaskCompletion.is_reversed.is_(False),
        )
        .all()
    )
    # Enforce distinct by request_id defensively
    seen = set()
    distinct_rows = []
    for row in rows:
        if row.request_id not in seen:
            seen.add(row.request_id)
            distinct_rows.append(row)
    return distinct_rows


def _has_unresolved_serious_safety_finding(db: Session, user_id: str) -> bool:
    return (
        db.query(Report)
        .filter(
            Report.target_type == "user",
            Report.target_id == user_id,
            Report.category == "SAFETY",
            Report.status.in_(["OPEN", "IN_REVIEW"]),
        )
        .first()
        is not None
    )


def evaluate_rule_for_volunteer(
    db: Session,
    user_id: str,
    badge_def: BadgeDefinition,
) -> Tuple[bool, Dict[str, Any]]:
    """
    Deterministic rule evaluator for a single BadgeDefinition.
    AI NEVER decides badge eligibility — only structured, confirmed records do.
    Returns (is_eligible, progress_and_evidence_summary).
    """
    criteria = json.loads(badge_def.criteria_json)
    rule_type = criteria.get("rule_type")

    valid_tasks = _valid_confirmed_tasks(db, user_id)
    has_safety_hold = _has_unresolved_serious_safety_finding(db, user_id)

    if rule_type == "confirmed_tasks_min":
        min_tasks = int(criteria.get("min_tasks", 1))
        min_categories = int(criteria.get("min_categories", 0))
        require_no_safety = bool(criteria.get("require_no_safety_finding", False))

        categories = set()
        for t in valid_tasks:
            req = db.get(HelpRequest, t.request_id)
            if req:
                categories.add(req.category)

        eligible = len(valid_tasks) >= min_tasks
        if min_categories > 0:
            eligible = eligible and len(categories) >= min_categories
        if require_no_safety:
            eligible = eligible and not has_safety_hold

        return eligible, {
            "confirmed_tasks": len(valid_tasks),
            "required_tasks": min_tasks,
            "categories_covered": sorted(categories),
            "required_categories": min_categories,
            "safety_clear": not has_safety_hold,
            "rule_version": badge_def.rule_version,
        }

    if rule_type == "consistent_months":
        min_tasks = int(criteria.get("min_tasks", 15))
        min_months = int(criteria.get("min_months", 3))
        months = set()
        for t in valid_tasks:
            ts = t.confirmed_at or t.completed_at
            if ts:
                months.add(f"{ts.year}-{ts.month:02d}")
        eligible = (len(valid_tasks) >= min_tasks) and (len(months) >= min_months) and (not has_safety_hold)
        return eligible, {
            "confirmed_tasks": len(valid_tasks),
            "required_tasks": min_tasks,
            "distinct_months": len(months),
            "required_months": min_months,
            "safety_clear": not has_safety_hold,
            "rule_version": badge_def.rule_version,
        }

    if rule_type == "skill_mentor":
        min_cat_tasks = int(criteria.get("min_category_tasks", 5))
        allowed_statuses = set(criteria.get("allowed_skill_statuses", ["PRACTICAL_DEMONSTRATED", "PARTNER_VERIFIED"]))
        claims = (
            db.query(VolunteerSkillClaim)
            .filter(
                VolunteerSkillClaim.user_id == user_id,
                VolunteerSkillClaim.status.in_(list(allowed_statuses)),
            )
            .all()
        )
        cat_counts: Dict[str, int] = {}
        for t in valid_tasks:
            req = db.get(HelpRequest, t.request_id)
            if req:
                cat_counts[req.category] = cat_counts.get(req.category, 0) + 1

        matched_categories = []
        best_count = 0
        for c in claims:
            cat = c.skill.category if c.skill else ""
            cnt = cat_counts.get(cat, 0)
            best_count = max(best_count, cnt)
            if cnt >= min_cat_tasks:
                matched_categories.append({"skill": c.skill.name, "category": cat, "tasks": cnt})

        eligible = len(matched_categories) > 0
        return eligible, {
            "verified_or_demonstrated_skills": len(claims),
            "best_category_tasks": best_count,
            "required_category_tasks": min_cat_tasks,
            "matched": matched_categories,
            "rule_version": badge_def.rule_version,
        }

    if rule_type == "micro_pod_host":
        min_pods = int(criteria.get("min_pods", 3))
        pods = (
            db.query(MicroPodSession)
            .filter(
                MicroPodSession.host_user_id == user_id,
                MicroPodSession.status == "COMPLETED",
                MicroPodSession.host_confirmed.is_(True),
                MicroPodSession.participant_confirmed.is_(True),
                MicroPodSession.attendee_count > 0,
            )
            .all()
        )
        eligible = len(pods) >= min_pods
        return eligible, {
            "completed_pods": len(pods),
            "required_pods": min_pods,
            "total_attendees": sum(p.attendee_count for p in pods),
            "rule_version": badge_def.rule_version,
        }

    if rule_type == "knowledge_echo":
        min_posts = int(criteria.get("min_posts", 3))
        posts = (
            db.query(KnowledgePost)
            .filter(
                KnowledgePost.author_user_id == user_id,
                KnowledgePost.moderator_approved.is_(True),
                KnowledgePost.privacy_reviewed.is_(True),
            )
            .all()
        )
        eligible = len(posts) >= min_posts
        return eligible, {
            "approved_posts": len(posts),
            "required_posts": min_posts,
            "post_ids": [p.id for p in posts],
            "rule_version": badge_def.rule_version,
        }

    if rule_type == "community_bridge":
        # Helped others (at least 1 confirmed task as volunteer) AND confirmed at least 1 help request posted by self
        helped_count = len(valid_tasks)
        requested_confirmed = (
            db.query(TaskCompletion)
            .join(HelpRequest, HelpRequest.id == TaskCompletion.request_id)
            .filter(
                HelpRequest.requester_id == user_id,
                TaskCompletion.completion_status == "CONFIRMED",
            )
            .count()
        )
        eligible = helped_count >= 1 and requested_confirmed >= 1
        return eligible, {
            "confirmed_tasks": helped_count,
            "requested_confirmed": requested_confirmed,
            "required_tasks": 1,
            "rule_version": badge_def.rule_version,
        }

    if rule_type == "verified_specialist":
        min_skills = int(criteria.get("min_skills", 1))
        verified_claims = (
            db.query(VolunteerSkillClaim)
            .filter(
                VolunteerSkillClaim.user_id == user_id,
                VolunteerSkillClaim.status.in_(["PRACTICAL_DEMONSTRATED", "PARTNER_VERIFIED"]),
            )
            .all()
        )
        eligible = len(verified_claims) >= min_skills
        return eligible, {
            "verified_skills": len(verified_claims),
            "required_skills": min_skills,
            "rule_version": badge_def.rule_version,
        }

    if rule_type == "trust_steward":
        min_tasks = int(criteria.get("min_tasks", 10))
        profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == user_id).first()
        is_public = bool(profile and profile.visibility == "public")
        eligible = len(valid_tasks) >= min_tasks and not has_safety_hold and is_public
        return eligible, {
            "confirmed_tasks": len(valid_tasks),
            "required_tasks": min_tasks,
            "safety_clear": not has_safety_hold,
            "public_passport": is_public,
            "rule_version": badge_def.rule_version,
        }

    return False, {"error": f"Unknown rule_type: {rule_type}", "rule_version": badge_def.rule_version}


def issue_credential_for_badge(
    db: Session,
    *,
    volunteer_badge: VolunteerBadge,
    badge_def: BadgeDefinition,
    profile: VolunteerProfile,
    actor_id: str = "system",
) -> Credential:
    """Issue a signed Open Badges 3.0 / W3C VC 2.0 credential if not already issued."""
    if volunteer_badge.credential:
        return volunteer_badge.credential

    cred_id = generate_credential_id()
    now = utcnow()
    expires_at = (
        now + timedelta(days=badge_def.expires_after_days)
        if badge_def.expires_after_days
        else None
    )
    evidence_summary = json.loads(volunteer_badge.evidence_summary_json or "{}")

    vc_payload = build_open_badge_credential(
        credential_id=cred_id,
        recipient_public_slug=profile.public_slug,
        recipient_display_name=profile.display_name,
        badge_slug=badge_def.slug,
        badge_name=badge_def.name,
        badge_description=badge_def.description,
        criteria_narrative=badge_def.criteria_text,
        criteria_version=badge_def.rule_version,
        evidence_summary=evidence_summary,
        issued_at=now,
        expires_at=expires_at,
    )
    signed_jws, key_id = sign_credential(vc_payload)

    cred = Credential(
        id=cred_id,
        volunteer_badge_id=volunteer_badge.id,
        issuer_id=settings.issuer_did_or_id,
        signed_payload=signed_jws,
        credential_json=json.dumps(vc_payload),
        proof_format="EdDSA-JWS-2020",
        key_id=key_id,
        status="ACTIVE",
        expires_at=expires_at,
        issued_at=now,
    )
    db.add(cred)
    db.flush()

    event = CredentialStatusEvent(
        credential_id=cred.id,
        status="ACTIVE",
        actor_id=actor_id,
        reason_code="INITIAL_ISSUANCE",
        internal_note=f"Issued deterministically under {badge_def.slug}@{badge_def.rule_version}",
    )
    db.add(event)

    log_audit(
        db,
        actor_type="system" if actor_id == "system" else "user",
        actor_id=actor_id,
        action="CREDENTIAL_ISSUED",
        target_type="credential",
        target_id=cred.id,
        after={
            "badge_slug": badge_def.slug,
            "criteria_version": badge_def.rule_version,
            "key_id": key_id,
        },
    )
    return cred


def evaluate_and_award_badges_for_user(
    db: Session,
    user_id: str,
    *,
    actor_id: str = "system",
) -> List[Dict[str, Any]]:
    """
    Idempotently evaluate all active badge definitions for a volunteer.
    Awards newly eligible badges and issues signed credentials in the same transaction.
    Preserves historical rule versions on previously earned badges.
    """
    user = db.get(User, user_id)
    if not user or not user.profile:
        return []

    active_defs = (
        db.query(BadgeDefinition)
        .filter(BadgeDefinition.active.is_(True))
        .all()
    )

    newly_awarded = []
    for bdef in active_defs:
        # Idempotency: skip if user already holds an active award for this badge slug
        existing_same_slug = (
            db.query(VolunteerBadge)
            .filter(
                VolunteerBadge.user_id == user_id,
                VolunteerBadge.badge_slug == bdef.slug,
                VolunteerBadge.status == "ACTIVE",
            )
            .first()
        )
        if existing_same_slug:
            continue

        eligible, summary = evaluate_rule_for_volunteer(db, user_id, bdef)
        if not eligible:
            continue

        vb = VolunteerBadge(
            user_id=user_id,
            badge_definition_id=bdef.id,
            badge_slug=bdef.slug,
            criteria_version=bdef.rule_version,
            awarded_at=utcnow(),
            status="ACTIVE",
            visibility="public",
            evidence_summary_json=json.dumps(summary),
        )
        db.add(vb)
        db.flush()

        cred = issue_credential_for_badge(
            db,
            volunteer_badge=vb,
            badge_def=bdef,
            profile=user.profile,
            actor_id=actor_id,
        )

        log_audit(
            db,
            actor_type="system" if actor_id == "system" else "user",
            actor_id=actor_id,
            action="BADGE_AWARDED_DETERMINISTIC",
            target_type="volunteer_badge",
            target_id=vb.id,
            after={
                "user_id": user_id,
                "badge_slug": bdef.slug,
                "criteria_version": bdef.rule_version,
                "credential_id": cred.id,
            },
        )
        newly_awarded.append(
            {
                "volunteer_badge_id": vb.id,
                "badge_slug": bdef.slug,
                "badge_name": bdef.name,
                "criteria_version": bdef.rule_version,
                "credential_id": cred.id,
            }
        )

    return newly_awarded
