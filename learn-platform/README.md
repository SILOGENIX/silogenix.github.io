# SILOGENIX Learn V1 — Independent Education Platform

Additive-only education platform built inside `learn-platform/` alongside the frozen existing SILOGENIX static website (`https://silogenix.github.io/`).

> **Boundary guarantee:** Zero existing website files (HTML, CSS, JS, routing, URLs, or GitHub Pages deployment config) were modified. All existing engineering tools are connected exclusively through verified external links in `backend/app/resource_registry.py`.

## Architecture

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons (15 screens).
- **Backend (`backend/`)**: Python FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic migrations, bcrypt + JWT auth (with optional Supabase JWT verification), RBAC, rate limiting, security headers.
- **Database (`database/`)**: PostgreSQL schema (`schema_postgres.sql`) + Row-Level Security policies (`rls_policies.sql`). Local development & pytest also support SQLite with zero external DB setup.
- **Existing site integration**: Verified registry of all **23 live `https://silogenix.github.io/` URLs**.

## Included V1 Modules & Screens (15)

1. Homepage (`/`)
2. Course Catalog (`/courses`) — 9 categories, difficulty, search
3. Course Detail (`/courses/:slug`) — enrollment, modules, lessons, objectives
4. Lesson Viewer (`/lessons/:lessonId`) — diagrams, code, knowledge check, completion, external tool links
5. Learning Dashboard (`/dashboard`) — 100% live persistent DB metrics
6. Learning Roadmaps (`/roadmaps`) — Student, RTL, Verification, Physical Design tracks
7. Project Catalog (`/projects`) — 10 initial projects
8. Project Detail (`/projects/:projectId`) — stages, prerequisites, architecture, private progress/notes
9. Assessment Platform (`/assessments`) — 8 quizzes, timed runner, server-side scoring, attempt history
10. Engineering Portfolio (`/portfolio`) — private-by-default evidence items + public portfolio showcase
11. User Profile (`/profile`)
12. Admin Dashboard (`/admin`) — analytics, course creation/publication, RBAC user management
13. Login & Password Recovery (`/login`)
14. Registration (`/register`)
15. Account Settings (`/settings`)

## Seeded Demo Accounts (Local Dev Only)

Seeded demo accounts (administrator, instructor and student) are created by the local seed script. Their passwords are intentionally not published here: set them in your local `.env` / seed configuration, and never enable seeded accounts in a deployed environment.

## Quick Start (Local)

### Backend
```bash
cd learn-platform/backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

### Frontend
```bash
cd learn-platform/frontend
npm install
copy .env.example .env
npm run dev
```
App URL: `http://localhost:5173`

### Tests
```bash
cd learn-platform/backend
pytest
```
```bash
cd learn-platform/frontend
npm run build
```

### Docker Compose (PostgreSQL + Backend + Frontend)
```bash
cd learn-platform
docker compose up --build
```
