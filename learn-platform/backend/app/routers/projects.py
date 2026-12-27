from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Project, ProjectProgress, ResourceLink, User
from app.schemas import ProjectOut, ProjectProgressUpdate, ResourceLinkOut
from app.security import get_current_user, get_optional_user

router = APIRouter(prefix="/projects", tags=["Projects"])


def build_project_out(db: Session, p: Project, user: User | None) -> ProjectOut:
    rel_res = None
    if p.related_resource_id:
        r = db.query(ResourceLink).filter(ResourceLink.id == p.related_resource_id).first()
        if r:
            rel_res = ResourceLinkOut.model_validate(r)

    user_status = "not_started"
    user_notes = ""
    if user:
        pp = (
            db.query(ProjectProgress)
            .filter(ProjectProgress.user_id == user.id, ProjectProgress.project_id == p.id)
            .first()
        )
        if pp:
            user_status = pp.status
            user_notes = pp.notes

    return ProjectOut(
        id=p.id,
        title=p.title,
        description=p.description,
        difficulty=p.difficulty,
        prerequisites=p.prerequisites or [],
        learning_objectives=p.learning_objectives or [],
        architecture_overview=p.architecture_overview,
        stages=p.stages or [],
        related_resource_id=p.related_resource_id,
        related_lesson_ids=p.related_lesson_ids or [],
        published=p.published,
        related_resource=rel_res,
        user_status=user_status,
        user_notes=user_notes,
    )


@router.get("", response_model=list[ProjectOut])
def list_projects(
    difficulty: str | None = Query(default=None),
    search: str | None = Query(default=None),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    q = db.query(Project).filter(Project.published.is_(True))
    if difficulty:
        q = q.filter(Project.difficulty == difficulty)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter((Project.title.ilike(like)) | (Project.description.ilike(like)))
    return [build_project_out(db, p, user) for p in q.order_by(Project.difficulty, Project.title).all()]


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    p = db.query(Project).filter(Project.id == project_id, Project.published.is_(True)).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return build_project_out(db, p, user)


@router.put("/{project_id}/progress", response_model=ProjectOut)
def update_project_progress(
    project_id: str,
    payload: ProjectProgressUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = db.query(Project).filter(Project.id == project_id, Project.published.is_(True)).first()
    if not p:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    pp = (
        db.query(ProjectProgress)
        .filter(ProjectProgress.user_id == user.id, ProjectProgress.project_id == project_id)
        .first()
    )
    now = datetime.now(timezone.utc)
    if not pp:
        pp = ProjectProgress(
            user_id=user.id,
            project_id=project_id,
            status=payload.status,
            notes=payload.notes or "",
            completed_at=now if payload.status == "completed" else None,
        )
        db.add(pp)
    else:
        pp.status = payload.status
        if payload.notes is not None:
            pp.notes = payload.notes
        pp.completed_at = now if payload.status == "completed" else None

    db.commit()
    return build_project_out(db, p, user)
