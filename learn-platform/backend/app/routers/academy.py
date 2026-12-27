from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Course, Enrollment, Lesson, LessonProgress, Module, ResourceLink, User
from app.schemas import (
    CourseDetailOut,
    CourseSummaryOut,
    EnrollmentOut,
    LessonOut,
    LessonProgressUpdate,
    LessonSummaryOut,
    ModuleOut,
    ResourceLinkOut,
)
from app.security import get_current_user, get_optional_user

router = APIRouter(prefix="/academy", tags=["Learning Academy"])


def build_course_summary(db: Session, course: Course, user: User | None) -> CourseSummaryOut:
    lesson_ids = [
        row[0]
        for row in db.query(Lesson.id)
        .join(Module, Lesson.module_id == Module.id)
        .filter(Module.course_id == course.id, Lesson.published.is_(True))
        .all()
    ]
    lesson_count = len(lesson_ids)
    enrolled = False
    completed = 0
    if user:
        enrolled = (
            db.query(Enrollment)
            .filter(Enrollment.user_id == user.id, Enrollment.course_id == course.id)
            .first()
            is not None
        )
        if lesson_ids:
            completed = (
                db.query(LessonProgress)
                .filter(
                    LessonProgress.user_id == user.id,
                    LessonProgress.lesson_id.in_(lesson_ids),
                    LessonProgress.status == "completed",
                )
                .count()
            )
    pct = int(round((completed / lesson_count) * 100)) if lesson_count > 0 else 0
    return CourseSummaryOut(
        id=course.id,
        title=course.title,
        slug=course.slug,
        description=course.description,
        category=course.category,
        difficulty=course.difficulty,
        objectives=course.objectives or [],
        estimated_hours=course.estimated_hours,
        published=course.published,
        lesson_count=lesson_count,
        enrolled=enrolled,
        completed_lessons=completed,
        progress_percent=pct,
    )


@router.get("/categories", response_model=list[str])
def list_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(Course.category)
        .filter(Course.published.is_(True))
        .distinct()
        .order_by(Course.category)
        .all()
    )
    return [r[0] for r in rows]


@router.get("/courses", response_model=list[CourseSummaryOut])
def list_courses(
    category: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    search: str | None = Query(default=None),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    q = db.query(Course).filter(Course.published.is_(True))
    if category:
        q = q.filter(Course.category == category)
    if difficulty:
        q = q.filter(Course.difficulty == difficulty)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter((Course.title.ilike(like)) | (Course.description.ilike(like)))
    courses = q.order_by(Course.title).all()
    return [build_course_summary(db, c, user) for c in courses]


@router.get("/courses/{slug_or_id}", response_model=CourseDetailOut)
def get_course(
    slug_or_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    course = (
        db.query(Course)
        .filter(
            Course.published.is_(True),
            (Course.slug == slug_or_id) | (Course.id == slug_or_id),
        )
        .first()
    )
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    summary = build_course_summary(db, course, user)
    progress_map: dict[str, str] = {}
    if user:
        for lp in db.query(LessonProgress).filter(LessonProgress.user_id == user.id).all():
            progress_map[lp.lesson_id] = lp.status

    modules_out: list[ModuleOut] = []
    for mod in course.modules:
        lessons_out = [
            LessonSummaryOut(
                id=l.id,
                module_id=l.module_id,
                title=l.title,
                sequence=l.sequence,
                published=l.published,
                user_status=progress_map.get(l.id),
            )
            for l in mod.lessons
            if l.published
        ]
        modules_out.append(
            ModuleOut(
                id=mod.id,
                course_id=mod.course_id,
                title=mod.title,
                sequence=mod.sequence,
                lessons=lessons_out,
            )
        )
    return CourseDetailOut(**summary.model_dump(), modules=modules_out)


@router.post("/courses/{course_id}/enroll", response_model=EnrollmentOut, status_code=status.HTTP_201_CREATED)
def enroll_course(
    course_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = db.query(Course).filter(Course.id == course_id, Course.published.is_(True)).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    existing = (
        db.query(Enrollment)
        .filter(Enrollment.user_id == user.id, Enrollment.course_id == course_id)
        .first()
    )
    if existing:
        return EnrollmentOut.model_validate(existing)

    enrollment = Enrollment(user_id=user.id, course_id=course_id, status="active")
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return EnrollmentOut.model_validate(enrollment)


@router.get("/lessons/{lesson_id}", response_model=LessonOut)
def get_lesson(
    lesson_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id, Lesson.published.is_(True)).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    user_status = None
    if user:
        lp = (
            db.query(LessonProgress)
            .filter(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id)
            .first()
        )
        user_status = lp.status if lp else None

    rel_resources: list[ResourceLinkOut] = []
    if lesson.related_resource_ids:
        rows = (
            db.query(ResourceLink)
            .filter(ResourceLink.id.in_(lesson.related_resource_ids), ResourceLink.published.is_(True))
            .all()
        )
        rel_resources = [ResourceLinkOut.model_validate(r) for r in rows]

    return LessonOut(
        id=lesson.id,
        module_id=lesson.module_id,
        title=lesson.title,
        content=lesson.content,
        diagram_ascii=lesson.diagram_ascii,
        code_example=lesson.code_example,
        image_url=lesson.image_url,
        objectives=lesson.objectives or [],
        knowledge_check=lesson.knowledge_check or [],
        related_resource_ids=lesson.related_resource_ids or [],
        sequence=lesson.sequence,
        published=lesson.published,
        user_status=user_status,
        related_resources=rel_resources,
    )


@router.put("/lessons/{lesson_id}/progress")
def update_lesson_progress(
    lesson_id: str,
    payload: LessonProgressUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id, Lesson.published.is_(True)).first()
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    # Auto-enroll user into parent course if not already enrolled
    mod = db.query(Module).filter(Module.id == lesson.module_id).first()
    if mod:
        enrollment = (
            db.query(Enrollment)
            .filter(Enrollment.user_id == user.id, Enrollment.course_id == mod.course_id)
            .first()
        )
        if not enrollment:
            enrollment = Enrollment(user_id=user.id, course_id=mod.course_id, status="active")
            db.add(enrollment)
            db.flush()

    lp = (
        db.query(LessonProgress)
        .filter(LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id)
        .first()
    )
    now = datetime.now(timezone.utc)
    if not lp:
        lp = LessonProgress(
            user_id=user.id,
            lesson_id=lesson.id,
            status=payload.status,
            completed_at=now if payload.status == "completed" else None,
        )
        db.add(lp)
    else:
        lp.status = payload.status
        lp.completed_at = now if payload.status == "completed" else None

    db.flush()

    # Check if entire course is now complete
    if mod:
        total_lessons = (
            db.query(Lesson.id)
            .join(Module, Lesson.module_id == Module.id)
            .filter(Module.course_id == mod.course_id, Lesson.published.is_(True))
            .all()
        )
        ids = [r[0] for r in total_lessons]
        completed_count = (
            db.query(LessonProgress)
            .filter(
                LessonProgress.user_id == user.id,
                LessonProgress.lesson_id.in_(ids),
                LessonProgress.status == "completed",
            )
            .count()
        )
        enrollment = (
            db.query(Enrollment)
            .filter(Enrollment.user_id == user.id, Enrollment.course_id == mod.course_id)
            .first()
        )
        if enrollment and ids and completed_count >= len(ids):
            enrollment.status = "completed"
        elif enrollment and enrollment.status == "completed" and completed_count < len(ids):
            enrollment.status = "active"

    db.commit()
    return {"lesson_id": lesson.id, "status": lp.status, "completed_at": lp.completed_at}


@router.get("/recommendations", response_model=list[CourseSummaryOut])
def get_recommendations(
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    courses = db.query(Course).filter(Course.published.is_(True)).order_by(Course.difficulty, Course.title).all()
    summaries = [build_course_summary(db, c, user) for c in courses]
    if not user:
        return summaries[:3]
    unenrolled = [s for s in summaries if not s.enrolled]
    in_progress = [s for s in summaries if s.enrolled and s.progress_percent < 100]
    return (in_progress + unenrolled)[:4]
