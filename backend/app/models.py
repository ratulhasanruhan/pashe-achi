import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(String(64), primary_key=True, default=new_uuid)
    name = Column(String(200), nullable=False)
    domain = Column(String(200), nullable=False)
    status = Column(String(32), nullable=False, default="APPROVED")  # APPROVED, SUSPENDED
    delegated_categories_json = Column(Text, nullable=False, default="[]")
    verifier_policy = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True, default=new_uuid)
    auth_subject = Column(String(128), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False)
    phone = Column(String(32), nullable=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="volunteer")  # volunteer, requester, org_verifier, reviewer, admin
    organization_id = Column(String(64), ForeignKey("organizations.id"), nullable=True)
    email_verified_at = Column(DateTime(timezone=True), nullable=True)
    phone_verified_at = Column(DateTime(timezone=True), nullable=True)
    identity_checked_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    profile = relationship("VolunteerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    organization = relationship("Organization")


class VolunteerProfile(Base):
    __tablename__ = "volunteer_profiles"

    user_id = Column(String(64), ForeignKey("users.id"), primary_key=True)
    public_slug = Column(String(64), unique=True, nullable=False, index=True)
    display_name = Column(String(120), nullable=False)
    bio = Column(Text, nullable=False, default="")
    focus_area = Column(String(160), nullable=False, default="")
    broad_region = Column(String(120), nullable=False, default="")
    languages_json = Column(Text, nullable=False, default='["Bangla", "English"]')
    visibility = Column(String(16), nullable=False, default="private")  # public | private
    show_location = Column(Boolean, nullable=False, default=True)
    show_contact_verified = Column(Boolean, nullable=False, default=True)
    show_organization = Column(Boolean, nullable=False, default=True)
    show_stats = Column(Boolean, nullable=False, default=True)
    consent_published_at = Column(DateTime(timezone=True), nullable=True)
    avatar_key = Column(String(255), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")


class SkillCatalog(Base):
    __tablename__ = "skill_catalog"

    id = Column(String(64), primary_key=True, default=new_uuid)
    slug = Column(String(80), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    name_bn = Column(String(160), nullable=False, default="")
    category = Column(String(80), nullable=False)
    rubric_version = Column(String(64), nullable=False)
    rubric_json = Column(Text, nullable=False)
    is_regulated = Column(Boolean, nullable=False, default=False)
    active = Column(Boolean, nullable=False, default=True)


class VolunteerSkillClaim(Base):
    __tablename__ = "volunteer_skill_claims"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    skill_id = Column(String(64), ForeignKey("skill_catalog.id"), nullable=False)
    status = Column(String(40), nullable=False, default="SELF_DECLARED")
    claimed_level = Column(String(40), nullable=False, default="intermediate")
    description = Column(Text, nullable=False, default="")
    visibility = Column(String(16), nullable=False, default="public")  # public | private
    verified_org_name = Column(String(200), nullable=True)
    assessed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    skill = relationship("SkillCatalog")
    user = relationship("User")
    evidence_assets = relationship("EvidenceAsset", back_populates="claim", cascade="all, delete-orphan")
    assessments = relationship("SkillAssessment", back_populates="claim", cascade="all, delete-orphan")


class EvidenceAsset(Base):
    __tablename__ = "evidence_assets"

    id = Column(String(64), primary_key=True, default=new_uuid)
    owner_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    claim_id = Column(String(64), ForeignKey("volunteer_skill_claims.id"), nullable=False, index=True)
    object_key = Column(String(255), unique=True, nullable=False)
    original_filename = Column(String(255), nullable=False)
    mime_type = Column(String(120), nullable=False)
    size_bytes = Column(Integer, nullable=False, default=0)
    checksum = Column(String(128), nullable=False)
    extracted_text = Column(Text, nullable=False, default="")
    evidence_kind = Column(String(64), nullable=False, default="portfolio")  # portfolio, certificate, repo, document
    visibility = Column(String(24), nullable=False, default="private")
    scan_status = Column(String(32), nullable=False, default="CLEAN")  # CLEAN, QUARANTINED
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    claim = relationship("VolunteerSkillClaim", back_populates="evidence_assets")


class AIAssessmentRun(Base):
    __tablename__ = "ai_assessment_runs"

    id = Column(String(64), primary_key=True, default=new_uuid)
    subject_type = Column(String(64), nullable=False)
    subject_id = Column(String(64), nullable=False, index=True)
    provider = Column(String(64), nullable=False)
    model = Column(String(120), nullable=False)
    prompt_version = Column(String(64), nullable=False)
    rubric_version = Column(String(64), nullable=False)
    input_refs_json = Column(Text, nullable=False, default="[]")
    redacted_input_preview = Column(Text, nullable=False, default="")
    output_json = Column(Text, nullable=False, default="{}")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SkillAssessment(Base):
    __tablename__ = "skill_assessments"

    id = Column(String(64), primary_key=True, default=new_uuid)
    claim_id = Column(String(64), ForeignKey("volunteer_skill_claims.id"), nullable=False, index=True)
    assessment_type = Column(String(64), nullable=False, default="AI_ASSISTED_SKILL_REVIEW")
    rubric_version = Column(String(64), nullable=False)
    ai_run_id = Column(String(64), ForeignKey("ai_assessment_runs.id"), nullable=True)
    reviewer_id = Column(String(64), ForeignKey("users.id"), nullable=True)
    status = Column(String(32), nullable=False, default="REVIEW_REQUIRED")  # PENDING, REVIEW_REQUIRED, APPROVED, MORE_EVIDENCE, REJECTED
    outcome = Column(String(64), nullable=True)
    criteria_json = Column(Text, nullable=False, default="[]")
    missing_evidence_json = Column(Text, nullable=False, default="[]")
    inconsistencies_json = Column(Text, nullable=False, default="[]")
    recommended_next_step = Column(Text, nullable=False, default="")
    human_review_required = Column(Boolean, nullable=False, default=True)
    reviewer_reason_code = Column(String(64), nullable=True)
    reviewer_note = Column(Text, nullable=True)
    decided_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    claim = relationship("VolunteerSkillClaim", back_populates="assessments")
    ai_run = relationship("AIAssessmentRun")


class HelpRequest(Base):
    __tablename__ = "help_requests"

    id = Column(String(64), primary_key=True, default=new_uuid)
    requester_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    assigned_volunteer_id = Column(String(64), ForeignKey("users.id"), nullable=True, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False)
    description = Column(Text, nullable=False, default="")
    status = Column(String(32), nullable=False, default="ASSIGNED")  # OPEN, ASSIGNED, COMPLETED, CONFIRMED, DISPUTED, REVERSED
    privacy_level = Column(String(32), nullable=False, default="private")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class CommunityHub(Base):
    """Any grassroots community, street school, club, or relief group open for volunteers."""

    __tablename__ = "community_hubs"

    id = Column(String(64), primary_key=True, default=new_uuid)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    name = Column(String(160), nullable=False)
    category = Column(String(80), nullable=False)
    broad_region = Column(String(120), nullable=False, default="Dhaka Division")
    description = Column(Text, nullable=False, default="")
    volunteer_role = Column(String(220), nullable=False, default="Community Volunteer")
    schedule = Column(String(160), nullable=False, default="Flexible / Weekends")
    spots_needed = Column(Integer, nullable=False, default=10)
    created_by_user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    status = Column(String(20), nullable=False, default="OPEN")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class CommunityMembership(Base):
    __tablename__ = "community_memberships"
    __table_args__ = (UniqueConstraint("hub_id", "user_id", name="uq_community_member"),)

    id = Column(String(64), primary_key=True, default=new_uuid)
    hub_id = Column(String(64), ForeignKey("community_hubs.id"), nullable=False)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    joined_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class TaskCompletion(Base):
    __tablename__ = "task_completions"
    __table_args__ = (UniqueConstraint("request_id", "volunteer_id", name="uq_task_completion_req_vol"),)

    id = Column(String(64), primary_key=True, default=new_uuid)
    request_id = Column(String(64), ForeignKey("help_requests.id"), nullable=False, index=True)
    volunteer_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    completion_status = Column(String(32), nullable=False, default="SUBMITTED")  # SUBMITTED, CONFIRMED, DISPUTED, REVERSED
    completion_note = Column(Text, nullable=False, default="")
    estimated_minutes = Column(Integer, nullable=False, default=30)
    is_disputed = Column(Boolean, nullable=False, default=False)
    is_reversed = Column(Boolean, nullable=False, default=False)
    completed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    confirmed_at = Column(DateTime(timezone=True), nullable=True)

    request = relationship("HelpRequest")
    confirmation = relationship("RequesterConfirmation", back_populates="completion", uselist=False, cascade="all, delete-orphan")


class RequesterConfirmation(Base):
    __tablename__ = "requester_confirmations"

    id = Column(String(64), primary_key=True, default=new_uuid)
    completion_id = Column(String(64), ForeignKey("task_completions.id"), unique=True, nullable=False)
    code_hash = Column(String(128), nullable=False)
    salt = Column(String(64), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    attempts = Column(Integer, nullable=False, default=0)
    max_attempts = Column(Integer, nullable=False, default=5)
    confirmed_at = Column(DateTime(timezone=True), nullable=True)
    feedback_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    completion = relationship("TaskCompletion", back_populates="confirmation")


class MicroPodSession(Base):
    __tablename__ = "micro_pod_sessions"

    id = Column(String(64), primary_key=True, default=new_uuid)
    host_user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False)
    attendee_count = Column(Integer, nullable=False, default=0)
    host_confirmed = Column(Boolean, nullable=False, default=True)
    participant_confirmed = Column(Boolean, nullable=False, default=True)
    status = Column(String(32), nullable=False, default="COMPLETED")
    completed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class KnowledgePost(Base):
    __tablename__ = "knowledge_posts"

    id = Column(String(64), primary_key=True, default=new_uuid)
    author_user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False)
    privacy_reviewed = Column(Boolean, nullable=False, default=True)
    moderator_approved = Column(Boolean, nullable=False, default=True)
    approved_by = Column(String(64), nullable=True)
    approved_at = Column(DateTime(timezone=True), default=utcnow, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class BadgeDefinition(Base):
    __tablename__ = "badge_definitions"
    __table_args__ = (UniqueConstraint("slug", "rule_version", name="uq_badge_def_slug_version"),)

    id = Column(String(64), primary_key=True, default=new_uuid)
    slug = Column(String(80), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    name_bn = Column(String(160), nullable=False, default="")
    family = Column(String(80), nullable=False)
    description = Column(Text, nullable=False, default="")
    description_bn = Column(Text, nullable=False, default="")
    criteria_text = Column(Text, nullable=False, default="")
    criteria_text_bn = Column(Text, nullable=False, default="")
    criteria_json = Column(Text, nullable=False)
    rule_version = Column(String(32), nullable=False, default="1.0")
    issuer_name = Column(String(120), nullable=False, default="PasheAchi")
    active = Column(Boolean, nullable=False, default=True)
    expires_after_days = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class VolunteerBadge(Base):
    __tablename__ = "volunteer_badges"
    __table_args__ = (UniqueConstraint("user_id", "badge_slug", "criteria_version", name="uq_vol_badge_idempotent"),)

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    badge_definition_id = Column(String(64), ForeignKey("badge_definitions.id"), nullable=False)
    badge_slug = Column(String(80), nullable=False)
    criteria_version = Column(String(32), nullable=False)
    awarded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    status = Column(String(32), nullable=False, default="ACTIVE")  # ACTIVE, SUSPENDED, REVOKED, EXPIRED
    visibility = Column(String(16), nullable=False, default="public")  # public | private
    evidence_summary_json = Column(Text, nullable=False, default="{}")

    definition = relationship("BadgeDefinition")
    credential = relationship("Credential", back_populates="volunteer_badge", uselist=False)


class Credential(Base):
    __tablename__ = "credentials"

    id = Column(String(64), primary_key=True)  # opaque cred_...
    volunteer_badge_id = Column(String(64), ForeignKey("volunteer_badges.id"), unique=True, nullable=False)
    issuer_id = Column(String(255), nullable=False)
    signed_payload = Column(Text, nullable=False)  # Compact EdDSA JWS
    credential_json = Column(Text, nullable=False)  # OB 3.0 / W3C VC 2.0 JSON
    proof_format = Column(String(64), nullable=False, default="EdDSA-JWS-2020")
    key_id = Column(String(128), nullable=False)
    status = Column(String(32), nullable=False, default="ACTIVE")
    expires_at = Column(DateTime(timezone=True), nullable=True)
    issued_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    volunteer_badge = relationship("VolunteerBadge", back_populates="credential")
    status_events = relationship("CredentialStatusEvent", back_populates="credential", cascade="all, delete-orphan")


class CredentialStatusEvent(Base):
    __tablename__ = "credential_status_events"

    id = Column(String(64), primary_key=True, default=new_uuid)
    credential_id = Column(String(64), ForeignKey("credentials.id"), nullable=False, index=True)
    status = Column(String(32), nullable=False)
    actor_id = Column(String(64), nullable=False)
    reason_code = Column(String(64), nullable=False)
    internal_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    credential = relationship("Credential", back_populates="status_events")


class OrganizationVerification(Base):
    __tablename__ = "organization_verifications"

    id = Column(String(64), primary_key=True, default=new_uuid)
    org_id = Column(String(64), ForeignKey("organizations.id"), nullable=False)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    claim_id = Column(String(64), ForeignKey("volunteer_skill_claims.id"), nullable=True)
    category = Column(String(80), nullable=False)
    status = Column(String(32), nullable=False, default="VERIFIED")
    evidence_ref = Column(String(255), nullable=True)
    reviewer_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    note = Column(Text, nullable=True)
    verified_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    organization = relationship("Organization")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(64), primary_key=True, default=new_uuid)
    actor_type = Column(String(32), nullable=False)  # user, system, ai_worker
    actor_id = Column(String(64), nullable=False)
    action = Column(String(120), nullable=False, index=True)
    target_type = Column(String(64), nullable=False)
    target_id = Column(String(64), nullable=False)
    before_json = Column(Text, nullable=True)
    after_json = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Report(Base):
    __tablename__ = "reports"

    id = Column(String(64), primary_key=True, default=new_uuid)
    reporter_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    target_type = Column(String(64), nullable=False)  # skill_assessment, task_completion, user, credential
    target_id = Column(String(64), nullable=False)
    category = Column(String(40), nullable=False)  # APPEAL, SAFETY, ANOMALY, DISPUTE
    reason = Column(Text, nullable=False)
    additional_evidence_text = Column(Text, nullable=True)
    status = Column(String(32), nullable=False, default="OPEN")  # OPEN, IN_REVIEW, RESOLVED, DISMISSED
    assigned_to = Column(String(64), nullable=True)
    resolution_note = Column(Text, nullable=True)
    resolved_by = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
