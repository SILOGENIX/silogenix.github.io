from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ResourceLink, Roadmap, RoadmapStage, RoadmapStageProgress, User
from app.schemas import ResourceLinkOut, RoadmapOut, RoadmapStageOut, StageProgressUpdate
from app.security import get_current_user, get_optional_user

router = APIRouter(prefix="/roadmaps", tags=["Learning Roadmaps"])


def build_roadmap_out(db: Session, rm: Roadmap, user: User | None) -> RoadmapOut:
    progress_map: dict[str, str] = {}
    if user:
        for sp in db.query(RoadmapStageProgress).filter(RoadmapStageProgress.user_id == user.id).all():
            progress_map[sp.stage_id] = sp.status

    all_res_ids: set[str] = set()
    for st in rm.stages:
        all_res_ids.update(st.linked_resource_ids or [])

    res_lookup: dict[str, ResourceLinkOut] = {}
    if all_res_ids:
        for row in db.query(ResourceLink).filter(ResourceLink.id.in_(all_res_ids), ResourceLink.published.is_(True)).all():
            res_lookup[row.id] = ResourceLinkOut.model_validate(row)

    stages_out: list[RoadmapStageOut] = []
    completed = 0
    for st in rm.stages:
        st_status = progress_map.get(st.id, "not_started")
        if st_status == "completed":
            completed += 1
        linked = [res_lookup[rid] for rid in (st.linked_resource_ids or []) if rid in res_lookup]
        stages_out.append(
            RoadmapStageOut(
                id=st.id,
                roadmap_id=st.roadmap_id,
                title=st.title,
                description=st.description,
                sequence=st.sequence,
                prerequisites=st.prerequisites or [],
                recommended_lessons=st.recommended_lessons or [],
                linked_resource_ids=st.linked_resource_ids or [],
                practical_assignment=st.practical_assignment,
                user_status=st_status,
                linked_resources=linked,
            )
        )

    total = len(stages_out)
    pct = int(round((completed / total) * 100)) if total > 0 else 0
    return RoadmapOut(
        id=rm.id,
        title=rm.title,
        audience=rm.audience,
        specialization=rm.specialization,
        description=rm.description,
        published=rm.published,
        stages=stages_out,
        completed_stages=completed,
        progress_percent=pct,
    )


@router.get("", response_model=list[RoadmapOut])
def list_roadmaps(
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    rows = db.query(Roadmap).filter(Roadmap.published.is_(True)).order_by(Roadmap.title).all()
    return [build_roadmap_out(db, r, user) for r in rows]


@router.get("/{roadmap_id}", response_model=RoadmapOut)
def get_roadmap(
    roadmap_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    rm = db.query(Roadmap).filter(Roadmap.id == roadmap_id, Roadmap.published.is_(True)).first()
    if not rm:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap not found")
    return build_roadmap_out(db, rm, user)


@router.put("/stages/{stage_id}/progress")
def update_stage_progress(
    stage_id: str,
    payload: StageProgressUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stage = db.query(RoadmapStage).filter(RoadmapStage.id == stage_id).first()
    if not stage:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap stage not found")

    rec = (
        db.query(RoadmapStageProgress)
        .filter(RoadmapStageProgress.user_id == user.id, RoadmapStageProgress.stage_id == stage_id)
        .first()
    )
    now = datetime.now(timezone.utc)
    if not rec:
        rec = RoadmapStageProgress(
            user_id=user.id,
            stage_id=stage_id,
            status=payload.status,
            completed_at=now if payload.status == "completed" else None,
        )
        db.add(rec)
    else:
        rec.status = payload.status
        rec.completed_at = now if payload.status == "completed" else None

    db.commit()
    return {"stage_id": stage_id, "status": rec.status, "completed_at": rec.completed_at}
