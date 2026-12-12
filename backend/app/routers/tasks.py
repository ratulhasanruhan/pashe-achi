from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import HelpRequest, TaskCompletion, User, VolunteerBadge, VolunteerProfile, VolunteerSkillClaim
from app.services.ai_engine import assist_help_request, generate_passport_impact_summary
from app.services.auth import get_current_user
from app.services.badge_engine import evaluate_and_award_badges_for_user
from app.services.confirmation import (
    create_task_completion_with_code,
    verify_and_confirm_completion,
)


router = APIRouter(prefix="/api/v1", tags=["tasks"])


class CreateHelpRequestBody(BaseModel):
    title: str
    category: str = "Education"
    description: str = ""
    assigned_volunteer_id: Optional[str] = None


class CompleteTaskBody(BaseModel):
    completion_note: str
    estimated_minutes: int = 30


class ConfirmCompletionBody(BaseModel):
    code: str
    feedback_note: str = ""


@router.get("/requests/open")
def list_open_requests(category: Optional[str] = None, db: Session = Depends(get_db)):
    """Public community help board: lists open help requests without exposing private requester PII."""
    q = db.query(HelpRequest).filter(HelpRequest.status == "OPEN")
    if category and category.strip() and category.strip().lower() != "all":
        q = q.filter(HelpRequest.category == category.strip())
    items = q.order_by(HelpRequest.created_at.desc()).limit(50).all()

    out = []
    for hr in items:
        req_user = db.get(User, hr.requester_id)
        out.append(
            {
                "id": hr.id,
                "title": hr.title,
                "category": hr.category,
                "description": hr.description,
                "status": hr.status,
                "requester_id": hr.requester_id,
                "requester_display_name": req_user.profile.display_name if req_user and req_user.profile else "Community Member",
                "broad_region": req_user.profile.broad_region if req_user and req_user.profile else "Bangladesh",
                "created_at": hr.created_at.isoformat(),
            }
        )
    return {"requests": out}


@router.get("/tasks")
def list_my_tasks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role in ("admin", "reviewer"):
        requests = db.query(HelpRequest).order_by(HelpRequest.created_at.desc()).limit(30).all()
    elif current_user.role == "requester":
        requests = (
            db.query(HelpRequest)
            .filter(HelpRequest.requester_id == current_user.id)
            .order_by(HelpRequest.created_at.desc())
            .all()
        )
    else:
        requests = (
            db.query(HelpRequest)
            .filter(
                or_(
                    HelpRequest.assigned_volunteer_id == current_user.id,
                    HelpRequest.requester_id == current_user.id,
                )
            )
            .order_by(HelpRequest.created_at.desc())
            .all()
        )

    out = []
    for hr in requests:
        tc = db.query(TaskCompletion).filter(TaskCompletion.request_id == hr.id).first()
        vol = db.get(User, hr.assigned_volunteer_id) if hr.assigned_volunteer_id else None
        req_user = db.get(User, hr.requester_id)
        out.append(
            {
                "id": hr.id,
                "title": hr.title,
                "category": hr.category,
                "description": hr.description,
                "status": hr.status,
                "requester_id": hr.requester_id,
                "requester_display_name": req_user.profile.display_name if req_user and req_user.profile else "Community Member",
                "assigned_volunteer_id": hr.assigned_volunteer_id,
                "volunteer_display_name": vol.profile.display_name if vol and vol.profile else None,
                "is_my_request": hr.requester_id == current_user.id,
                "is_my_volunteer_task": hr.assigned_volunteer_id == current_user.id,
                "created_at": hr.created_at.isoformat(),
                "completion": {
                    "id": tc.id,
                    "completion_status": tc.completion_status,
                    "completion_note": tc.completion_note,
                    "estimated_minutes": tc.estimated_minutes,
                    "completed_at": tc.completed_at.isoformat(),
                    "confirmed_at": tc.confirmed_at.isoformat() if tc.confirmed_at else None,
                    "confirmation_expires_at": tc.confirmation.expires_at.isoformat() if tc.confirmation else None,
                    "confirmation_attempts": tc.confirmation.attempts if tc.confirmation else 0,
                    "confirmation_max_attempts": tc.confirmation.max_attempts if tc.confirmation else 5,
                }
                if tc
                else None,
            }
        )
    return {"tasks": out}


@router.post("/tasks", status_code=status.HTTP_201_CREATED)
def create_help_request(
    body: CreateHelpRequestBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.title.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Title is required")
    hr = HelpRequest(
        requester_id=current_user.id,
        assigned_volunteer_id=body.assigned_volunteer_id,
        title=body.title.strip(),
        category=body.category.strip(),
        description=body.description.strip(),
        status="ASSIGNED" if body.assigned_volunteer_id else "OPEN",
    )
    db.add(hr)
    db.commit()
    db.refresh(hr)
    return {"id": hr.id, "title": hr.title, "category": hr.category, "status": hr.status}


@router.post("/tasks/{task_id}/claim")
def claim_help_request(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Any authenticated community member (other than the requester) can claim an OPEN request to help."""
    hr = db.get(HelpRequest, task_id)
    if not hr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Help request not found")
    if hr.requester_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot volunteer for your own help request",
        )
    if hr.status != "OPEN" or hr.assigned_volunteer_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This help request has already been claimed",
        )
    hr.assigned_volunteer_id = current_user.id
    hr.status = "ASSIGNED"
    db.commit()
    db.refresh(hr)
    return {
        "id": hr.id,
        "title": hr.title,
        "status": hr.status,
        "assigned_volunteer_id": hr.assigned_volunteer_id,
    }


@router.post("/tasks/{task_id}/complete", status_code=status.HTTP_201_CREATED)
def submit_task_completion(
    task_id: str,
    body: CompleteTaskBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Assigned volunteer submits completion. Generates a single-use, expiring confirmation code."""
    hr = db.get(HelpRequest, task_id)
    if not hr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Help request not found")
    if hr.assigned_volunteer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the assigned volunteer can submit completion for this task",
        )

    completion, plaintext_code = create_task_completion_with_code(
        db,
        help_request=hr,
        volunteer_id=current_user.id,
        completion_note=body.completion_note.strip(),
        estimated_minutes=body.estimated_minutes,
    )
    db.commit()
    return {
        "completion_id": completion.id,
        "request_id": hr.id,
        "completion_status": completion.completion_status,
        "one_time_confirmation_code": plaintext_code,
        "expires_at": completion.confirmation.expires_at.isoformat(),
        "notice": "Share this one-time code with the requester. Only a salted hash is stored on the server.",
    }


@router.post("/completions/{completion_id}/confirm")
def confirm_task_completion(
    completion_id: str,
    body: ConfirmCompletionBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Original requester confirms task completion with one-time code -> triggers deterministic badge engine."""
    completion = db.get(TaskCompletion, completion_id)
    if not completion:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task completion not found")

    verify_and_confirm_completion(
        db,
        completion=completion,
        requester_id=current_user.id,
        code=body.code,
        feedback_note=body.feedback_note,
    )
    newly_awarded = evaluate_and_award_badges_for_user(
        db,
        completion.volunteer_id,
        actor_id="system",
    )
    db.commit()
    return {
        "completion_id": completion.id,
        "completion_status": completion.completion_status,
        "confirmed_at": completion.confirmed_at.isoformat(),
        "newly_awarded_badges": newly_awarded,
    }


class AssistRequestBody(BaseModel):
    raw_text: str


@router.post("/ai/assist-request")
def ai_assist_help_request(body: AssistRequestBody):
    """AI Help Request Assistant: rewrites rough Bangla/English notes into clear, privacy-safe help requests."""
    if not body.raw_text or not body.raw_text.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Please enter a short description first")
    return assist_help_request(body.raw_text)


@router.post("/ai/passport-summary")
def ai_passport_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generates a grounded LinkedIn/CV impact summary strictly from the user's verified Passport records."""
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Passport profile not found")

    confirmed = (
        db.query(TaskCompletion)
        .filter(
            TaskCompletion.volunteer_id == current_user.id,
            TaskCompletion.completion_status == "CONFIRMED",
        )
        .all()
    )
    categories = sorted(
        {
            hr.category
            for tc in confirmed
            if (hr := db.get(HelpRequest, tc.request_id)) is not None
        }
    )
    skills = [
        cl.skill.name
        for cl in db.query(VolunteerSkillClaim).filter(VolunteerSkillClaim.user_id == current_user.id).all()
        if cl.skill
    ]
    badges = [
        vb.badge_definition.name
        for vb in db.query(VolunteerBadge)
        .filter(VolunteerBadge.user_id == current_user.id, VolunteerBadge.status == "ACTIVE")
        .all()
        if vb.badge_definition
    ]
    from app.config import settings as app_settings

    public_url = f"{app_settings.public_base_url.rstrip('/')}/v/{profile.public_slug}"
    return generate_passport_impact_summary(
        display_name=profile.display_name,
        focus_area=profile.focus_area,
        broad_region=profile.broad_region,
        confirmed_tasks=len(confirmed),
        categories=categories,
        skills=skills,
        badges=badges,
        public_url=public_url,
    )

