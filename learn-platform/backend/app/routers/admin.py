from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Assessment,
    AssessmentResult,
    Course,
    Enrollment,
    Lesson,
    LessonProgress,
    Module,
    PortfolioItem,
    Project,
    Question,
    ResourceLink,
    Roadmap,
    User,
)
from app.schemas import (
    AdminAnalyticsOut,
    AdminUserRoleUpdate,
    AssessmentCreate,
    CourseCreate,
    CourseUpdate,
    LessonCreate,
    ModuleCreate,
    ProjectCreate,
    QuestionAdminOut,
    QuestionCreate,
    ResourceLinkCreate,
    ResourceLinkOut,
    RoadmapCreate,
    UserOut,
)
from app.security import require_roles

router = APIRouter(prefix="/admin", tags=["Administration"])

admin_only = require_roles(["administrator"])
staff_only = require_roles(["administrator", "instructor"])


@router.get("/analytics", response_model=AdminAnalyticsOut)
def get_analytics(_staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    role_rows = db.query(User.role, func.count(User.id)).group_by(User.role).all()
    avg_score = db.query(func.avg(AssessmentResult.score)).scalar()
    return AdminAnalyticsOut(
        total_users=db.query(User).count(),
        users_by_role={r: c for r, c in role_rows},
        total_courses=db.query(Course).count(),
        published_courses=db.query(Course).filter(Course.published.is_(True)).count(),
        total_lessons=db.query(Lesson).count(),
        total_enrollments=db.query(Enrollment).count(),
        total_lesson_completions=db.query(LessonProgress).filter(LessonProgress.status == "completed").count(),
        total_roadmaps=db.query(Roadmap).count(),
        total_projects=db.query(Project).count(),
        total_assessments=db.query(Assessment).count(),
        total_questions=db.query(Question).count(),
        total_assessment_attempts=db.query(AssessmentResult).count(),
        average_assessment_score=round(float(avg_score), 1) if avg_score is not None else 0.0,
        total_resource_links=db.query(ResourceLink).count(),
        public_portfolio_items=db.query(PortfolioItem).filter(PortfolioItem.visibility == "public").count(),
        private_portfolio_items=db.query(PortfolioItem).filter(PortfolioItem.visibility == "private").count(),
    )


@router.get("/users", response_model=list[UserOut])
def list_users(_admin: User = Depends(admin_only), db: Session = Depends(get_db)):
    return [UserOut.model_validate(u) for u in db.query(User).order_by(User.created_at.desc()).all()]


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user_role(
    user_id: str,
    payload: AdminUserRoleUpdate,
    _admin: User = Depends(admin_only),
    db: Session = Depends(get_db),
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if payload.role is not None:
        u.role = payload.role
    if payload.is_active is not None:
        u.is_active = payload.is_active
    db.commit()
    db.refresh(u)
    return UserOut.model_validate(u)


@router.get("/courses")
def list_all_courses(_staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    return [
        {
            "id": c.id,
            "title": c.title,
            "slug": c.slug,
            "category": c.category,
            "difficulty": c.difficulty,
            "published": c.published,
            "module_count": len(c.modules),
        }
        for c in db.query(Course).order_by(Course.created_at.desc()).all()
    ]


@router.post("/courses", status_code=status.HTTP_201_CREATED)
def create_course(payload: CourseCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    if db.query(Course).filter(Course.slug == payload.slug).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Course slug already exists")
    c = Course(**payload.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": c.id, "title": c.title, "slug": c.slug, "published": c.published}


@router.patch("/courses/{course_id}")
def update_course(
    course_id: str,
    payload: CourseUpdate,
    _staff: User = Depends(staff_only),
    db: Session = Depends(get_db),
):
    c = db.query(Course).filter(Course.id == course_id).first()
    if not c:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return {"id": c.id, "title": c.title, "published": c.published}


@router.post("/modules", status_code=status.HTTP_201_CREATED)
def create_module(payload: ModuleCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    if not db.query(Course).filter(Course.id == payload.course_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    m = Module(**payload.model_dump())
    db.add(m)
    db.commit()
    db.refresh(m)
    return {"id": m.id, "course_id": m.course_id, "title": m.title, "sequence": m.sequence}


@router.post("/lessons", status_code=status.HTTP_201_CREATED)
def create_lesson(payload: LessonCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    if not db.query(Module).filter(Module.id == payload.module_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")
    l = Lesson(**payload.model_dump())
    db.add(l)
    db.commit()
    db.refresh(l)
    return {"id": l.id, "title": l.title, "published": l.published}


@router.post("/roadmaps", status_code=status.HTTP_201_CREATED)
def create_roadmap(payload: RoadmapCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    rm = Roadmap(**payload.model_dump())
    db.add(rm)
    db.commit()
    db.refresh(rm)
    return {"id": rm.id, "title": rm.title, "published": rm.published}


@router.post("/projects", status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    p = Project(**payload.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)
    return {"id": p.id, "title": p.title, "published": p.published}


@router.post("/resources", response_model=ResourceLinkOut, status_code=status.HTTP_201_CREATED)
def create_resource(payload: ResourceLinkCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    if db.query(ResourceLink).filter(ResourceLink.external_url == payload.external_url).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Resource URL already exists")
    r = ResourceLink(**payload.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return ResourceLinkOut.model_validate(r)


@router.post("/assessments", status_code=status.HTTP_201_CREATED)
def create_assessment(payload: AssessmentCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    a = Assessment(**payload.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return {"id": a.id, "title": a.title, "published": a.published}


@router.get("/questions", response_model=list[QuestionAdminOut])
def list_questions(_staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    return [QuestionAdminOut.model_validate(q) for q in db.query(Question).order_by(Question.created_at.desc()).all()]


@router.post("/questions", response_model=QuestionAdminOut, status_code=status.HTTP_201_CREATED)
def create_question(payload: QuestionCreate, _staff: User = Depends(staff_only), db: Session = Depends(get_db)):
    if not db.query(Assessment).filter(Assessment.id == payload.assessment_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    q = Question(**payload.model_dump())
    db.add(q)
    db.commit()
    db.refresh(q)
    return QuestionAdminOut.model_validate(q)
