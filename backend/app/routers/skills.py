import json
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    EvidenceAsset,
    Report,
    SkillAssessment,
    SkillCatalog,
    User,
    VolunteerSkillClaim,
)
from app.services.ai_engine import run_ai_skill_assessment
from app.services.audit import log_audit
from app.services.auth import get_current_user
from app.services.storage import (
    create_signed_evidence_token,
    extract_text_with_textract,
    read_private_evidence,
    save_private_evidence,
    sniff_and_validate_upload,
    verify_signed_evidence_token,
)


router = APIRouter(prefix="/api/v1", tags=["skills"])


class CreateSkillClaimRequest(BaseModel):
    skill_slug: str
    self_assessed_level: str = "intermediate"
    description: str = ""
    visibility: str = "public"


class UpdateSkillClaimRequest(BaseModel):
    visibility: Optional[str] = None
    description: Optional[str] = None


class StartAssessmentRequest(BaseModel):
    assessment_type: str = "AI_ASSISTED_SKILL_REVIEW"  # AI_ASSISTED_SKILL_REVIEW | PRACTICAL_ASSESSMENT


class AppealRequest(BaseModel):
    reason: str
    additional_evidence_text: str = ""


def _serialize_assessment(a: SkillAssessment) -> dict:
    return {
        "assessment_id": a.id,
        "claim_id": a.claim_id,
        "status": a.status,
        "assessment_type": a.assessment_type,
        "rubric_version": a.rubric_version,
        "outcome": a.outcome,
        "criteria": json.loads(a.criteria_json or "[]"),
        "missing_evidence": json.loads(a.missing_evidence_json or "[]"),
        "inconsistencies": json.loads(a.inconsistencies_json or "[]"),
        "recommended_next_step": a.recommended_next_step,
        "human_review_required": a.human_review_required,
        "reviewer_id": a.reviewer_id,
        "reviewer_reason_code": a.reviewer_reason_code,
        "reviewer_note": a.reviewer_note,
        "decided_at": a.decided_at.isoformat() if a.decided_at else None,
        "created_at": a.created_at.isoformat(),
        "ai_run": {
            "id": a.ai_run.id,
            "provider": a.ai_run.provider,
            "model": a.ai_run.model,
            "prompt_version": a.ai_run.prompt_version,
            "input_refs": json.loads(a.ai_run.input_refs_json or "[]"),
        }
        if a.ai_run
        else None,
    }


def _can_view_claim_private(user: User, claim: VolunteerSkillClaim) -> bool:
    if user.id == claim.user_id:
        return True
    if user.role in ("reviewer", "admin"):
        return True
    if user.role == "org_verifier" and user.organization and user.organization.status == "APPROVED":
        cats = json.loads(user.organization.delegated_categories_json or "[]")
        if claim.skill.category in cats:
            return True
    return False


@router.get("/skills/catalog")
def list_skill_catalog(db: Session = Depends(get_db)):
    skills = db.query(SkillCatalog).filter(SkillCatalog.active.is_(True)).all()
    return {
        "skills": [
            {
                "id": s.id,
                "slug": s.slug,
                "name": s.name,
                "name_bn": s.name_bn,
                "category": s.category,
                "rubric_version": s.rubric_version,
                "rubric": json.loads(s.rubric_json),
                "is_regulated": s.is_regulated,
            }
            for s in skills
        ]
    }


@router.post("/me/skills", status_code=status.HTTP_201_CREATED)
def create_skill_claim(
    body: CreateSkillClaimRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    skill = db.query(SkillCatalog).filter(SkillCatalog.slug == body.skill_slug, SkillCatalog.active.is_(True)).first()
    if not skill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found in catalog")

    existing = (
        db.query(VolunteerSkillClaim)
        .filter(VolunteerSkillClaim.user_id == current_user.id, VolunteerSkillClaim.skill_id == skill.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You already have a claim for this skill")

    claim = VolunteerSkillClaim(
        user_id=current_user.id,
        skill_id=skill.id,
        status="SELF_DECLARED",
        claimed_level=body.self_assessed_level,
        description=body.description.strip(),
        visibility="private" if body.visibility == "private" else "public",
    )
    db.add(claim)
    db.flush()

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action="SKILL_CLAIM_CREATED",
        target_type="volunteer_skill_claim",
        target_id=claim.id,
        after={"skill_slug": skill.slug, "status": claim.status},
    )
    db.commit()
    db.refresh(claim)
    return {
        "id": claim.id,
        "skill_slug": skill.slug,
        "skill_name": skill.name,
        "status": claim.status,
        "claimed_level": claim.claimed_level,
        "description": claim.description,
        "visibility": claim.visibility,
    }


@router.get("/me/skills/{claim_id}")
def get_skill_claim_detail(
    claim_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    claim = db.get(VolunteerSkillClaim, claim_id)
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill claim not found")
    if not _can_view_claim_private(current_user, claim):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view private skill evidence")

    assessments = (
        db.query(SkillAssessment)
        .filter(SkillAssessment.claim_id == claim.id)
        .order_by(SkillAssessment.created_at.desc())
        .all()
    )
    appeals = (
        db.query(Report)
        .filter(
            Report.category == "APPEAL",
            Report.target_type == "skill_assessment",
            Report.target_id.in_([a.id for a in assessments] or ["__none__"]),
        )
        .order_by(Report.created_at.desc())
        .all()
    )

    return {
        "id": claim.id,
        "user_id": claim.user_id,
        "skill_slug": claim.skill.slug,
        "skill_name": claim.skill.name,
        "skill_name_bn": claim.skill.name_bn,
        "category": claim.skill.category,
        "is_regulated": claim.skill.is_regulated,
        "rubric_version": claim.skill.rubric_version,
        "rubric": json.loads(claim.skill.rubric_json),
        "status": claim.status,
        "claimed_level": claim.claimed_level,
        "description": claim.description,
        "visibility": claim.visibility,
        "verified_org_name": claim.verified_org_name,
        "assessed_at": claim.assessed_at.isoformat() if claim.assessed_at else None,
        "evidence": [
            {
                "id": ev.id,
                "original_filename": ev.original_filename,
                "mime_type": ev.mime_type,
                "size_bytes": ev.size_bytes,
                "evidence_kind": ev.evidence_kind,
                "visibility": ev.visibility,
                "scan_status": ev.scan_status,
                "extracted_text_preview": ev.extracted_text[:400],
                "created_at": ev.created_at.isoformat(),
            }
            for ev in claim.evidence_assets
        ],
        "assessments": [_serialize_assessment(a) for a in assessments],
        "appeals": [
            {
                "id": r.id,
                "assessment_id": r.target_id,
                "reason": r.reason,
                "additional_evidence_text": r.additional_evidence_text,
                "status": r.status,
                "resolution_note": r.resolution_note,
                "created_at": r.created_at.isoformat(),
            }
            for r in appeals
        ],
    }


@router.patch("/me/skills/{claim_id}")
def update_skill_claim(
    claim_id: str,
    body: UpdateSkillClaimRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    claim = db.get(VolunteerSkillClaim, claim_id)
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill claim not found")
    if claim.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the claim owner can edit this claim")

    if body.visibility in ("public", "private"):
        claim.visibility = body.visibility
    if body.description is not None:
        claim.description = body.description.strip()
    db.commit()
    return {"id": claim.id, "visibility": claim.visibility, "description": claim.description}


@router.post("/skills/{claim_id}/evidence", status_code=status.HTTP_201_CREATED)
async def upload_skill_evidence(
    claim_id: str,
    evidence_kind: str = Form("portfolio"),
    notes_text: str = Form(""),
    file: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Attach private evidence (file upload or text artifact) to a skill claim. Owner only."""
    claim = db.get(VolunteerSkillClaim, claim_id)
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill claim not found")
    if claim.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the skill claim owner can upload evidence")

    if file is not None:
        raw_bytes = await file.read()
        declared_mime = file.content_type or "text/plain"
        filename = file.filename or "evidence.txt"
        checksum, scan_status = sniff_and_validate_upload(raw_bytes, declared_mime, filename)
        ext = Path(filename).suffix or ".bin"
        object_key = save_private_evidence(raw_bytes, ext)
        extracted = notes_text.strip()
        if declared_mime in ("text/plain", "text/markdown", "application/json"):
            file_text = raw_bytes.decode("utf-8", errors="ignore")
            extracted = f"{extracted}\n{file_text}".strip() if extracted else file_text
        elif declared_mime in ("image/png", "image/jpeg", "application/pdf"):
            ocr_text = extract_text_with_textract(raw_bytes, declared_mime)
            if ocr_text:
                extracted = f"{extracted}\n[OCR] {ocr_text}".strip() if extracted else f"[OCR] {ocr_text}"
        size_bytes = len(raw_bytes)
    else:
        if not notes_text.strip():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Provide either a file or evidence text")
        raw_bytes = notes_text.strip().encode("utf-8")
        declared_mime = "text/plain"
        filename = f"{evidence_kind}_note.txt"
        checksum, scan_status = sniff_and_validate_upload(raw_bytes, declared_mime, filename)
        object_key = save_private_evidence(raw_bytes, ".txt")
        extracted = notes_text.strip()
        size_bytes = len(raw_bytes)

    ev = EvidenceAsset(
        owner_id=current_user.id,
        claim_id=claim.id,
        object_key=object_key,
        original_filename=filename,
        mime_type=declared_mime,
        size_bytes=size_bytes,
        checksum=checksum,
        extracted_text=extracted[:10000],
        evidence_kind=evidence_kind,
        visibility="private",
        scan_status=scan_status,
    )
    db.add(ev)
    if claim.status == "SELF_DECLARED":
        claim.status = "EVIDENCE_SUBMITTED"
    db.flush()

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action="EVIDENCE_UPLOADED_PRIVATE",
        target_type="evidence_asset",
        target_id=ev.id,
        after={"claim_id": claim.id, "mime_type": declared_mime, "size_bytes": size_bytes},
    )
    db.commit()
    db.refresh(ev)

    return {
        "id": ev.id,
        "claim_id": claim.id,
        "original_filename": ev.original_filename,
        "mime_type": ev.mime_type,
        "size_bytes": ev.size_bytes,
        "evidence_kind": ev.evidence_kind,
        "visibility": ev.visibility,
        "scan_status": ev.scan_status,
        "claim_status": claim.status,
    }


@router.get("/evidence/{evidence_id}/signed-url")
def get_signed_evidence_url(
    evidence_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Issue a time-limited signed URL for private evidence. Owner or authorized reviewer only."""
    ev = db.get(EvidenceAsset, evidence_id)
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence asset not found")
    if not _can_view_claim_private(current_user, ev.claim):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Private evidence access denied")

    token, exp = create_signed_evidence_token(ev.id, current_user.id, ttl_seconds=300)
    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action="PRIVATE_EVIDENCE_URL_ISSUED",
        target_type="evidence_asset",
        target_id=ev.id,
        after={"expires_at": exp},
    )
    db.commit()
    return {
        "evidence_id": ev.id,
        "download_path": f"/api/v1/evidence/{ev.id}/download?token={token}&uid={current_user.id}",
        "expires_at": exp,
    }


@router.get("/evidence/{evidence_id}/download")
def download_private_evidence(
    evidence_id: str,
    token: str = Query(...),
    uid: str = Query(...),
    db: Session = Depends(get_db),
):
    ev = db.get(EvidenceAsset, evidence_id)
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evidence asset not found")
    if not verify_signed_evidence_token(ev.id, uid, token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid or expired signed evidence token")

    data = read_private_evidence(ev.object_key)
    return Response(
        content=data,
        media_type=ev.mime_type,
        headers={"Content-Disposition": f'inline; filename="{ev.original_filename}"'},
    )


@router.post("/skills/{claim_id}/assessments", status_code=status.HTTP_201_CREATED)
def start_skill_assessment(
    claim_id: str,
    body: StartAssessmentRequest = StartAssessmentRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run an AI-assisted rubric assessment (owner or reviewer). AI suggests; never issues badges."""
    claim = db.get(VolunteerSkillClaim, claim_id)
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill claim not found")
    if not _can_view_claim_private(current_user, claim):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to assess this skill claim")
    if len(claim.evidence_assets) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload at least one evidence item before starting an assessment",
        )

    assessment, _ai_run = run_ai_skill_assessment(db, claim=claim, actor_id=current_user.id)
    db.commit()
    db.refresh(assessment)
    return _serialize_assessment(assessment)


@router.get("/assessments/{assessment_id}")
def get_assessment(
    assessment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.get(SkillAssessment, assessment_id)
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    if not _can_view_claim_private(current_user, assessment.claim):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this assessment")
    return _serialize_assessment(assessment)


@router.post("/assessments/{assessment_id}/appeal", status_code=status.HTTP_201_CREATED)
def appeal_assessment(
    assessment_id: str,
    body: AppealRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.get(SkillAssessment, assessment_id)
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    if assessment.claim.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the volunteer can appeal their assessment")

    report = Report(
        reporter_id=current_user.id,
        target_type="skill_assessment",
        target_id=assessment.id,
        category="APPEAL",
        reason=body.reason.strip(),
        additional_evidence_text=body.additional_evidence_text.strip() or None,
        status="OPEN",
    )
    db.add(report)
    db.flush()

    log_audit(
        db,
        actor_type="user",
        actor_id=current_user.id,
        action="ASSESSMENT_APPEAL_OPENED",
        target_type="report",
        target_id=report.id,
        after={"assessment_id": assessment.id},
    )
    db.commit()
    return {
        "appeal_id": report.id,
        "assessment_id": assessment.id,
        "status": report.status,
        "message": "Appeal submitted for independent human review.",
    }
