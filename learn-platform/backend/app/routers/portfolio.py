from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AssessmentResult,
    Course,
    Enrollment,
    PortfolioItem,
    Profile,
    Project,
    ProjectProgress,
    User,
)
from app.schemas import (
    PortfolioItemCreate,
    PortfolioItemOut,
    PortfolioItemUpdate,
    ProfileOut,
    PublicPortfolioOut,
)
from app.security import get_current_user

router = APIRouter(prefix="/portfolio", tags=["Portfolio"])


@router.get("/me", response_model=list[PortfolioItemOut])
def list_my_portfolio(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(PortfolioItem)
        .filter(PortfolioItem.user_id == user.id)
        .order_by(PortfolioItem.updated_at.desc())
        .all()
    )
    return [PortfolioItemOut.model_validate(r) for r in rows]


@router.post("/me", response_model=PortfolioItemOut, status_code=status.HTTP_201_CREATED)
def create_portfolio_item(
    payload: PortfolioItemCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = PortfolioItem(user_id=user.id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return PortfolioItemOut.model_validate(item)


@router.put("/me/{item_id}", response_model=PortfolioItemOut)
def update_portfolio_item(
    item_id: str,
    payload: PortfolioItemUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(PortfolioItem)
        .filter(PortfolioItem.id == item_id, PortfolioItem.user_id == user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio item not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return PortfolioItemOut.model_validate(item)


@router.delete("/me/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_portfolio_item(
    item_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(PortfolioItem)
        .filter(PortfolioItem.id == item_id, PortfolioItem.user_id == user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio item not found")
    db.delete(item)
    db.commit()


@router.get("/public", response_model=list[PublicPortfolioOut])
def list_public_portfolios(db: Session = Depends(get_db)):
    profiles = db.query(Profile).filter(Profile.portfolio_public.is_(True)).all()
    results: list[PublicPortfolioOut] = []
    for p in profiles:
        pub_items = (
            db.query(PortfolioItem)
            .filter(PortfolioItem.user_id == p.user_id, PortfolioItem.visibility == "public")
            .order_by(PortfolioItem.updated_at.desc())
            .all()
        )
        comp_courses = [
            row[0]
            for row in db.query(Course.title)
            .join(Enrollment, Enrollment.course_id == Course.id)
            .filter(Enrollment.user_id == p.user_id, Enrollment.status == "completed")
            .all()
        ]
        comp_projects = [
            row[0]
            for row in db.query(Project.title)
            .join(ProjectProgress, ProjectProgress.project_id == Project.id)
            .filter(ProjectProgress.user_id == p.user_id, ProjectProgress.status == "completed")
            .all()
        ]
        passed_count = (
            db.query(AssessmentResult)
            .filter(AssessmentResult.user_id == p.user_id, AssessmentResult.passed.is_(True))
            .count()
        )
        results.append(
            PublicPortfolioOut(
                profile=ProfileOut.model_validate(p),
                items=[PortfolioItemOut.model_validate(i) for i in pub_items],
                completed_courses=comp_courses,
                completed_projects=comp_projects,
                passed_assessments=passed_count,
            )
        )
    return results


@router.get("/public/{user_id}", response_model=PublicPortfolioOut)
def get_public_portfolio(user_id: str, db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.user_id == user_id, Profile.portfolio_public.is_(True)).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Public portfolio not found")

    pub_items = (
        db.query(PortfolioItem)
        .filter(PortfolioItem.user_id == user_id, PortfolioItem.visibility == "public")
        .order_by(PortfolioItem.updated_at.desc())
        .all()
    )
    comp_courses = [
        row[0]
        for row in db.query(Course.title)
        .join(Enrollment, Enrollment.course_id == Course.id)
        .filter(Enrollment.user_id == user_id, Enrollment.status == "completed")
        .all()
    ]
    comp_projects = [
        row[0]
        for row in db.query(Project.title)
        .join(ProjectProgress, ProjectProgress.project_id == Project.id)
        .filter(ProjectProgress.user_id == user_id, ProjectProgress.status == "completed")
        .all()
    ]
    passed_count = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == user_id, AssessmentResult.passed.is_(True))
        .count()
    )
    return PublicPortfolioOut(
        profile=ProfileOut.model_validate(profile),
        items=[PortfolioItemOut.model_validate(i) for i in pub_items],
        completed_courses=comp_courses,
        completed_projects=comp_projects,
        passed_assessments=passed_count,
    )
