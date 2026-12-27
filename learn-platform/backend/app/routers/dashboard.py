from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Assessment,
    AssessmentResult,
    Course,
    Enrollment,
    Lesson,
    LessonProgress,
    Project,
    ProjectProgress,
    ResourceLink,
    Roadmap,
    User,
)
from app.routers.academy import build_course_summary
from app.routers.projects import build_project_out
from app.routers.roadmaps import build_roadmap_out
from app.schemas import AssessmentResultOut, DashboardOut, ResourceLinkOut, UserOut
from app.security import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Learning Dashboard"])


@router.get("", response_model=DashboardOut)
def get_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    enrollments = db.query(Enrollment).filter(Enrollment.user_id == user.id).all()
    enrolled_ids = {e.course_id for e in enrollments}

    all_courses = db.query(Course).filter(Course.published.is_(True)).order_by(Course.title).all()
    enrolled_courses = [build_course_summary(db, c, user) for c in all_courses if c.id in enrolled_ids]
    recommended = [build_course_summary(db, c, user) for c in all_courses if c.id not in enrolled_ids][:3]

    total_lessons = db.query(Lesson).filter(Lesson.published.is_(True)).count()
    completed_lessons = (
        db.query(LessonProgress)
        .filter(LessonProgress.user_id == user.id, LessonProgress.status == "completed")
        .count()
    )
    pending_lessons = max(0, total_lessons - completed_lessons)
    overall_pct = int(round((completed_lessons / total_lessons) * 100)) if total_lessons > 0 else 0
    completed_courses_count = sum(1 for c in enrolled_courses if c.progress_percent == 100 and c.lesson_count > 0)

    proj_progress = db.query(ProjectProgress).filter(ProjectProgress.user_id == user.id).all()
    active_proj_ids = {pp.project_id for pp in proj_progress if pp.status == "in_progress"}
    completed_proj_count = sum(1 for pp in proj_progress if pp.status == "completed")
    active_projects = [
        build_project_out(db, p, user)
        for p in db.query(Project).filter(Project.id.in_(active_proj_ids)).all()
    ] if active_proj_ids else []

    attempts = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == user.id)
        .order_by(AssessmentResult.completed_at.desc())
        .all()
    )
    avg_score = round(sum(r.score for r in attempts) / len(attempts), 1) if attempts else 0.0
    titles = {a.id: a.title for a in db.query(Assessment).all()}
    recent_results = [
        AssessmentResultOut(
            id=r.id,
            user_id=r.user_id,
            assessment_id=r.assessment_id,
            assessment_title=titles.get(r.assessment_id, ""),
            score=r.score,
            correct_count=r.correct_count,
            total_questions=r.total_questions,
            passed=r.passed,
            attempt_number=r.attempt_number,
            duration_sec=r.duration_sec,
            completed_at=r.completed_at,
            feedback=[],
        )
        for r in attempts[:5]
    ]

    # Pick most relevant roadmap from profile specialization, else first published
    spec = (user.profile.specialization if user.profile else "").lower()
    roadmaps = db.query(Roadmap).filter(Roadmap.published.is_(True)).order_by(Roadmap.title).all()
    chosen_rm = None
    for rm in roadmaps:
        if spec and spec in rm.specialization.lower():
            chosen_rm = rm
            break
    if not chosen_rm and roadmaps:
        chosen_rm = roadmaps[0]
    current_roadmap = build_roadmap_out(db, chosen_rm, user) if chosen_rm else None

    achievements: list[str] = []
    if completed_lessons >= 1:
        achievements.append("First Lesson Completed")
    if len(enrolled_courses) >= 1:
        achievements.append("Academy Enrolled")
    if any(r.passed for r in attempts):
        achievements.append("Assessment Passed")
    if completed_proj_count >= 1:
        achievements.append("Silicon Project Builder")
    if completed_courses_count >= 1:
        achievements.append("Course Finisher")

    quick_res = [
        ResourceLinkOut.model_validate(r)
        for r in db.query(ResourceLink).filter(ResourceLink.published.is_(True)).order_by(ResourceLink.title).limit(6).all()
    ]

    return DashboardOut(
        user=UserOut.model_validate(user),
        enrolled_courses_count=len(enrolled_courses),
        completed_courses_count=completed_courses_count,
        completed_lessons_count=completed_lessons,
        pending_lessons_count=pending_lessons,
        overall_progress_percent=overall_pct,
        active_projects_count=len(active_proj_ids),
        completed_projects_count=completed_proj_count,
        assessment_attempts_count=len(attempts),
        average_assessment_score=avg_score,
        achievements=achievements,
        enrolled_courses=enrolled_courses,
        current_roadmap=current_roadmap,
        recent_assessment_results=recent_results,
        active_projects=active_projects,
        recommended_courses=recommended,
        quick_resources=quick_res,
    )
