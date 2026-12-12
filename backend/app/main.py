import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import admin_review, auth, badges_verify, passport, skills, tasks
from app.seed import seed_catalog, seed_community_showcase, seed_demo_data
from app.services.storage import _use_s3

_db_initialized = False


def init_db_once() -> None:
    global _db_initialized
    if _db_initialized:
        return
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_catalog(db)
        if settings.app_env == "production":
            seed_community_showcase(db)
        else:
            seed_demo_data(db)
    finally:
        db.close()
    _db_initialized = True


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db_once()
    yield


if os.environ.get("VERCEL"):
    init_db_once()


app = FastAPI(
    title="PasheAchi Volunteer Passport & Trust System API",
    version="1.0.0",
    description="Evidence-backed volunteer profiles, deterministic badge rules, AI-assisted rubric review, and Ed25519 signed Open Badges 3.0 / W3C VC 2.0 credentials.",
    lifespan=lifespan,
)

_extra_origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        settings.public_base_url,
        *_extra_origins,
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(passport.router)
app.include_router(skills.router)
app.include_router(tasks.router)
app.include_router(badges_verify.router)
app.include_router(admin_review.router)


@app.get("/health")
def health():
    db_status = "ok"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"
    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "service": "pasheachi-volunteer-passport",
        "env": settings.app_env,
        "db": db_status,
        "storage": "s3" if _use_s3() else "local",
    }
