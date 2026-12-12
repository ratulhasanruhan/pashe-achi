import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Tuple

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models import HelpRequest, RequesterConfirmation, TaskCompletion, utcnow
from app.services.audit import log_audit


# Unambiguous uppercase alphanumeric alphabet (excludes 0/O, 1/I/L for human handshake clarity)
CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"


def generate_confirmation_code(length: int = 6) -> str:
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(length))


def hash_confirmation_code(code: str, salt: str) -> str:
    normalized = code.strip().upper()
    return hashlib.sha256(f"{salt}:{normalized}".encode("utf-8")).hexdigest()


def create_task_completion_with_code(
    db: Session,
    *,
    help_request: HelpRequest,
    volunteer_id: str,
    completion_note: str,
    estimated_minutes: int = 30,
) -> Tuple[TaskCompletion, str]:
    """
    Create a TaskCompletion and single-use salted-hash RequesterConfirmation.
    Returns (TaskCompletion, plaintext_code_shown_once).
    """
    existing = (
        db.query(TaskCompletion)
        .filter(
            TaskCompletion.request_id == help_request.id,
            TaskCompletion.volunteer_id == volunteer_id,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Completion already submitted for this task and volunteer",
        )

    completion = TaskCompletion(
        request_id=help_request.id,
        volunteer_id=volunteer_id,
        completion_status="SUBMITTED",
        completion_note=completion_note,
        estimated_minutes=estimated_minutes,
        completed_at=utcnow(),
    )
    db.add(completion)
    db.flush()

    plaintext_code = generate_confirmation_code(6)
    salt = secrets.token_hex(16)
    code_hash = hash_confirmation_code(plaintext_code, salt)
    expires_at = utcnow() + timedelta(seconds=settings.confirmation_code_ttl_seconds)

    confirmation = RequesterConfirmation(
        completion_id=completion.id,
        code_hash=code_hash,
        salt=salt,
        expires_at=expires_at,
        attempts=0,
        max_attempts=settings.confirmation_max_attempts,
    )
    db.add(confirmation)
    help_request.status = "COMPLETED"

    log_audit(
        db,
        actor_type="user",
        actor_id=volunteer_id,
        action="TASK_COMPLETION_SUBMITTED",
        target_type="task_completion",
        target_id=completion.id,
        after={"request_id": help_request.id, "expires_at": expires_at.isoformat()},
    )
    return completion, plaintext_code


def verify_and_confirm_completion(
    db: Session,
    *,
    completion: TaskCompletion,
    requester_id: str,
    code: str,
    feedback_note: str = "",
) -> TaskCompletion:
    """
    Enforce original requester-only access, single-use, TTL expiry, and brute-force attempt limit.
    """
    help_request = db.get(HelpRequest, completion.request_id)
    if not help_request:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Help request not found")

    if help_request.requester_id != requester_id:
        log_audit(
            db,
            actor_type="user",
            actor_id=requester_id,
            action="CONFIRMATION_UNAUTHORIZED_ATTEMPT",
            target_type="task_completion",
            target_id=completion.id,
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the original requester can confirm this task completion",
        )

    confirmation = completion.confirmation
    if not confirmation:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No confirmation code exists for this completion")

    if confirmation.confirmed_at is not None or completion.completion_status == "CONFIRMED":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This confirmation code has already been used (replay rejected)",
        )

    now = utcnow()
    expires_at = confirmation.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if now > expires_at:
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Confirmation code has expired",
        )

    if confirmation.attempts >= confirmation.max_attempts:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum confirmation attempts exceeded",
        )

    provided_hash = hash_confirmation_code(code, confirmation.salt)
    if not hmac.compare_digest(provided_hash, confirmation.code_hash):
        confirmation.attempts += 1
        log_audit(
            db,
            actor_type="user",
            actor_id=requester_id,
            action="CONFIRMATION_INVALID_CODE",
            target_type="task_completion",
            target_id=completion.id,
            after={"attempts": confirmation.attempts, "max_attempts": confirmation.max_attempts},
        )
        db.commit()
        remaining = max(0, confirmation.max_attempts - confirmation.attempts)
        if remaining == 0:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Invalid code. Maximum confirmation attempts exceeded",
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid confirmation code ({remaining} attempts remaining)",
        )

    confirmation.confirmed_at = now
    confirmation.feedback_note = feedback_note.strip() or None
    completion.completion_status = "CONFIRMED"
    completion.confirmed_at = now
    help_request.status = "CONFIRMED"

    log_audit(
        db,
        actor_type="user",
        actor_id=requester_id,
        action="TASK_COMPLETION_CONFIRMED",
        target_type="task_completion",
        target_id=completion.id,
        after={"volunteer_id": completion.volunteer_id, "confirmed_at": now.isoformat()},
    )
    db.flush()
    return completion
