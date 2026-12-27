from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ResourceLink
from app.schemas import ResourceLinkOut

router = APIRouter(prefix="/resources", tags=["Resource Registry"])


@router.get("", response_model=list[ResourceLinkOut])
def list_resources(
    category: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(ResourceLink).filter(ResourceLink.published.is_(True))
    if category:
        q = q.filter(ResourceLink.category == category)
    if difficulty:
        q = q.filter(ResourceLink.difficulty == difficulty)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            (ResourceLink.title.ilike(like))
            | (ResourceLink.description.ilike(like))
            | (ResourceLink.related_course.ilike(like))
        )
    return [ResourceLinkOut.model_validate(r) for r in q.order_by(ResourceLink.category, ResourceLink.title).all()]


@router.get("/categories", response_model=list[str])
def list_resource_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(ResourceLink.category)
        .filter(ResourceLink.published.is_(True))
        .distinct()
        .order_by(ResourceLink.category)
        .all()
    )
    return [r[0] for r in rows]
