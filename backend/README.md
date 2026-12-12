---
title: PasheAchi API
emoji: 🤝
colorFrom: green
colorTo: red
sdk: docker
app_port: 8000
pinned: false
---

# PasheAchi Backend API (Hugging Face Spaces)

FastAPI backend for **PasheAchi**, ready for Hugging Face Spaces (Docker SDK, free tier).

## Environment Variables (Space Settings → Variables and secrets)
- `APP_ENV=staging`
- `DATABASE_URL` — (Optional) Neon/Supabase PostgreSQL URL; defaults to local SQLite if omitted
- `JWT_SECRET` — Random secret string
- `SIGNED_URL_SECRET` — Random secret string
- `PUBLIC_BASE_URL` — Your Vercel frontend URL (e.g. `https://pashe-achi.vercel.app`)
- `CREDENTIAL_VERIFY_BASE_URL` — Your Vercel frontend URL
