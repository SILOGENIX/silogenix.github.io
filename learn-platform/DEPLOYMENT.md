# Deployment Guide — SILOGENIX Learn V1

The existing GitHub Pages site (`https://silogenix.github.io/`) stays untouched. Deploy the new platform independently using separate hosting for frontend, backend, and database.

## Proposed Production Domains

- Existing site (frozen): `https://silogenix.github.io/`
- New education frontend: `https://learn.silogenix.com/`
- New backend API: `https://api.silogenix.com/`

## 1. Database (PostgreSQL / Supabase)

1. Create a PostgreSQL 16+ database (or Supabase project).
2. Run `database/schema_postgres.sql` (or run Alembic migrations from `backend/`: `alembic upgrade head`).
3. If using Supabase Auth / PostgREST, apply `database/rls_policies.sql`.
4. Enable automated daily backups and restrict network access to backend IP/VPC where supported.

## 2. Backend (`learn-platform/backend`)

Deploy to Render, Railway, Fly.io, AWS ECS, or any container host using `backend/Dockerfile`:

Required environment variables:
- `ENVIRONMENT=production`
- `DATABASE_URL=postgresql+psycopg://<user>:<password>@<host>:5432/<db>`
- `JWT_SECRET_KEY=<strong-random-64-char-secret>`
- `ACCESS_TOKEN_EXPIRE_MINUTES=60`
- `CORS_ORIGINS=https://learn.silogenix.com`
- `EXISTING_SITE_URL=https://silogenix.github.io`
- `AUTO_CREATE_TABLES=false` (use Alembic migrations in production)
- `SEED_ON_STARTUP=false` (run `python -c "from app.database import SessionLocal; from app.seed import seed_database; db=SessionLocal(); seed_database(db); db.close()"` once intentionally, and rotate/remove seeded demo accounts before public launch!)
- Optional Supabase Auth: `SUPABASE_URL`, `SUPABASE_JWT_SECRET`

Verify: `GET https://api.silogenix.com/api/v1/health` returns `{"status":"ok",...}`.

## 3. Frontend (`learn-platform/frontend`)

Deploy to Vercel, Netlify, Cloudflare Pages, or Docker/Nginx (`frontend/Dockerfile`):

- Root directory: `learn-platform/frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL=https://api.silogenix.com/api/v1`
- SPA rewrite: route all paths to `index.html` (already configured in `frontend/nginx.conf`).

## 4. Security Checklist Before Go-Live

- [ ] Strong unique `JWT_SECRET_KEY` configured only in backend secret manager
- [ ] Seeded local demo accounts removed or passwords rotated
- [ ] HTTPS enforced on both `learn.silogenix.com` and `api.silogenix.com`
- [ ] `CORS_ORIGINS` restricted to production frontend origin(s)
- [ ] `ENVIRONMENT=production` (ensures password recovery endpoint never returns preview tokens)
- [ ] External email provider connected for password recovery tokens
- [ ] PostgreSQL backups verified
