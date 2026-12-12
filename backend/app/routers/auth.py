import json
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User, VolunteerProfile, utcnow
from app.services.audit import log_audit
from app.services.auth import create_access_token, get_current_user, hash_password, verify_password


router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    display_name: str
    role: str = "volunteer"  # volunteer | requester
    broad_region: str = "Dhaka Division"
    focus_area: str = "Community Support"
    languages: list[str] = ["Bangla", "English"]
    publish_publicly: bool = True


class DemoLoginRequest(BaseModel):
    user_id: str


def _user_summary(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "organization_id": user.organization_id,
        "organization_name": user.organization.name if user.organization else None,
        "display_name": user.profile.display_name if user.profile else user.email.split("@")[0].title(),
        "public_slug": user.profile.public_slug if user.profile else None,
    }


@router.post("/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower().strip()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": _user_summary(user)}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    email = body.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists")

    now = utcnow()
    safe_role = "requester" if body.role == "requester" else "volunteer"
    user = User(
        auth_subject=f"sub_{secrets.token_hex(8)}",
        email=email,
        password_hash=hash_password(body.password),
        role=safe_role,
        email_verified_at=now,
    )
    db.add(user)
    db.flush()

    if safe_role == "volunteer":
        profile = VolunteerProfile(
            user_id=user.id,
            public_slug=f"vol_{secrets.token_hex(4)}",
            display_name=body.display_name.strip(),
            focus_area=body.focus_area.strip(),
            broad_region=body.broad_region.strip(),
            languages_json=json.dumps(body.languages),
            visibility="public" if body.publish_publicly else "private",
            consent_published_at=now if body.publish_publicly else None,
        )
        db.add(profile)
        log_audit(
            db,
            actor_type="user",
            actor_id=user.id,
            action="VOLUNTEER_ONBOARDED",
            target_type="volunteer_profile",
            target_id=user.id,
            after={"visibility": profile.visibility, "public_slug": profile.public_slug},
        )
    else:
        log_audit(
            db,
            actor_type="user",
            actor_id=user.id,
            action="REQUESTER_REGISTERED",
            target_type="user",
            target_id=user.id,
            after={"role": safe_role},
        )
    db.commit()
    db.refresh(user)
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": _user_summary(user)}


@router.get("/personas")
def list_demo_personas(db: Session = Depends(get_db)):
    if settings.app_env == "production":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available in production")
    users = db.query(User).order_by(User.created_at.asc()).all()
    role_descriptions = {
        "volunteer": "Ayesha Rahman — Student Volunteer (9 confirmed tasks, Flutter evidence pack ready)",
        "requester": "Tanvir Ahmed — Help Requester (can confirm Task #10 with one-time code)",
        "reviewer": "Nusrat Jahan — Moderator / Reviewer (reviews AI-flagged skills, appeals & anomalies)",
        "org_verifier": "ABC Youth Club — Partner Organization Verifier (Education & Digital Skills)",
        "admin": "PasheAchi Admin — Badge Rules, Credential Lifecycle & Audit Logs",
    }
    return {
        "personas": [
            {
                **_user_summary(u),
                "label": role_descriptions.get(u.role, u.email),
            }
            for u in users
            if u.id.startswith("user_")
        ]
    }


@router.post("/demo-login")
def demo_login(body: DemoLoginRequest, db: Session = Depends(get_db)):
    if settings.app_env == "production":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not available in production")
    user = db.get(User, body.user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Demo persona not found")
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": _user_summary(user)}


@router.get("/me")
def me(current_user: User = Depends(get_current_user)):
    return {"user": _user_summary(current_user)}
