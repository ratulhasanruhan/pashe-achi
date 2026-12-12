import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import admin_review, auth, badges_verify, passport, skills, tasks
from app.seed import seed_demo_data

_db_initialized = False


def init_db_once() -> None:
    global _db_initialized
    if _db_initialized:
        return
    Base.metadata.create_all(bind=engine)
    if settings.app_env != "production":
        db = SessionLocal()
        try:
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

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        settings.public_base_url,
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
    return {"status": "ok", "service": "pasheachi-volunteer-passport", "env": settings.app_env}
