from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import HelpRequest, TaskCompletion, User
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
            .filter(HelpRequest.assigned_volunteer_id == current_user.id)
            .order_by(HelpRequest.created_at.desc())
            .all()
        )

    out = []
    for hr in requests:
        tc = db.query(TaskCompletion).filter(TaskCompletion.request_id == hr.id).first()
        vol = db.get(User, hr.assigned_volunteer_id) if hr.assigned_volunteer_id else None
        out.append(
            {
                "id": hr.id,
                "title": hr.title,
                "category": hr.category,
                "description": hr.description,
                "status": hr.status,
                "requester_id": hr.requester_id,
                "assigned_volunteer_id": hr.assigned_volunteer_id,
                "volunteer_display_name": vol.profile.display_name if vol and vol.profile else None,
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
