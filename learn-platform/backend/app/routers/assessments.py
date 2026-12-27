from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Assessment, AssessmentResult, Question, User
from app.schemas import (
    AssessmentDetailOut,
    AssessmentResultOut,
    AssessmentSubmitRequest,
    AssessmentSummaryOut,
    QuestionFeedback,
    QuestionPublicOut,
)
from app.security import get_current_user, get_optional_user

router = APIRouter(prefix="/assessments", tags=["Assessments"])


def _summary(db: Session, a: Assessment, user: User | None) -> AssessmentSummaryOut:
    q_count = db.query(Question).filter(Question.assessment_id == a.id).count()
    best_score = None
    attempt_count = 0
    if user:
        results = (
            db.query(AssessmentResult.score)
            .filter(AssessmentResult.user_id == user.id, AssessmentResult.assessment_id == a.id)
            .all()
        )
        if results:
            attempt_count = len(results)
            best_score = max(r[0] for r in results)
    return AssessmentSummaryOut(
        id=a.id,
        title=a.title,
        description=a.description,
        category=a.category,
        difficulty=a.difficulty,
        time_limit_min=a.time_limit_min,
        passing_score=a.passing_score,
        published=a.published,
        question_count=q_count,
        best_score=best_score,
        attempt_count=attempt_count,
    )


@router.get("", response_model=list[AssessmentSummaryOut])
def list_assessments(
    category: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    q = db.query(Assessment).filter(Assessment.published.is_(True))
    if category:
        q = q.filter(Assessment.category == category)
    if difficulty:
        q = q.filter(Assessment.difficulty == difficulty)
    return [_summary(db, a, user) for a in q.order_by(Assessment.category, Assessment.title).all()]


@router.get("/history", response_model=list[AssessmentResultOut])
def get_my_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == user.id)
        .order_by(AssessmentResult.completed_at.desc())
        .all()
    )
    titles = {a.id: a.title for a in db.query(Assessment).all()}
    return [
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
        for r in rows
    ]


@router.get("/{assessment_id}", response_model=AssessmentDetailOut)
def get_assessment(
    assessment_id: str,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    a = db.query(Assessment).filter(Assessment.id == assessment_id, Assessment.published.is_(True)).first()
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    summary = _summary(db, a, user)
    questions = [QuestionPublicOut.model_validate(q) for q in a.questions]
    return AssessmentDetailOut(**summary.model_dump(), questions=questions)


@router.post("/{assessment_id}/submit", response_model=AssessmentResultOut, status_code=status.HTTP_201_CREATED)
def submit_assessment(
    assessment_id: str,
    payload: AssessmentSubmitRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    a = db.query(Assessment).filter(Assessment.id == assessment_id, Assessment.published.is_(True)).first()
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    questions = db.query(Question).filter(Question.assessment_id == a.id).all()
    if not questions:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assessment has no questions")

    correct_count = 0
    feedback: list[QuestionFeedback] = []
    for q in questions:
        selected = str(payload.answers.get(q.id, "")).strip()
        is_ok = selected == q.correct_answer.strip()
        if is_ok:
            correct_count += 1
        feedback.append(
            QuestionFeedback(
                question_id=q.id,
                selected_answer=selected,
                correct_answer=q.correct_answer,
                is_correct=is_ok,
                explanation=q.explanation,
            )
        )

    total = len(questions)
    score = int(round((correct_count / total) * 100))
    passed = score >= a.passing_score

    prev_attempts = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == user.id, AssessmentResult.assessment_id == a.id)
        .count()
    )
    record = AssessmentResult(
        user_id=user.id,
        assessment_id=a.id,
        score=score,
        correct_count=correct_count,
        total_questions=total,
        passed=passed,
        attempt_number=prev_attempts + 1,
        answers_json={k: str(v) for k, v in payload.answers.items()},
        duration_sec=payload.duration_sec,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return AssessmentResultOut(
        id=record.id,
        user_id=record.user_id,
        assessment_id=record.assessment_id,
        assessment_title=a.title,
        score=record.score,
        correct_count=record.correct_count,
        total_questions=record.total_questions,
        passed=record.passed,
        attempt_number=record.attempt_number,
        duration_sec=record.duration_sec,
        completed_at=record.completed_at,
        feedback=feedback,
    )
