from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

RoleType = Literal["administrator", "instructor", "student", "professional"]
ExperienceLevel = Literal["student", "beginner", "intermediate", "advanced", "principal"]
DifficultyType = Literal["beginner", "intermediate", "advanced"]
EnrollmentStatus = Literal["active", "completed", "paused"]
LessonStatus = Literal["in_progress", "completed"]
ProjectStatus = Literal["not_started", "in_progress", "completed"]
QuestionType = Literal["mcq", "code_reading", "output_prediction", "scenario"]
VisibilityType = Literal["public", "private"]
PortfolioItemType = Literal["project", "course", "roadmap", "certificate", "achievement"]


# ---------------------------------------------------------------------------
# Auth & Users
# ---------------------------------------------------------------------------

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=120)
    role: Literal["student", "professional"] = "student"
    experience_level: ExperienceLevel = "beginner"
    specialization: str = Field(default="RTL Design", max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=16, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    display_name: str
    experience_level: str
    specialization: str
    bio: str
    portfolio_public: bool
    updated_at: datetime


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, min_length=2, max_length=120)
    experience_level: ExperienceLevel | None = None
    specialization: str | None = Field(default=None, min_length=2, max_length=100)
    bio: str | None = Field(default=None, max_length=2000)
    portfolio_public: bool | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: EmailStr
    role: str
    is_active: bool
    created_at: datetime
    profile: ProfileOut | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


class MessageResponse(BaseModel):
    message: str
    reset_token_preview: str | None = None


# ---------------------------------------------------------------------------
# Resource Registry (Verified External Links)
# ---------------------------------------------------------------------------

class ResourceLinkBase(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    category: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=2)
    external_url: str = Field(min_length=8, max_length=512)
    difficulty: DifficultyType = "beginner"
    related_course: str = ""
    learning_stage: str = ""
    published: bool = True

    @field_validator("external_url")
    @classmethod
    def validate_https_url(cls, v: str) -> str:
        if not (v.startswith("https://") or v.startswith("http://")):
            raise ValueError("external_url must start with https:// or http://")
        return v


class ResourceLinkCreate(ResourceLinkBase):
    pass


class ResourceLinkOut(ResourceLinkBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


# ---------------------------------------------------------------------------
# Academy (Courses, Modules, Lessons, Enrollments, Progress)
# ---------------------------------------------------------------------------

class KnowledgeCheckItem(BaseModel):
    question: str
    options: list[str]
    correct_answer: str
    explanation: str = ""


class LessonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    title: str
    content: str
    diagram_ascii: str
    code_example: str
    image_url: str
    objectives: list[str]
    knowledge_check: list[dict[str, Any]]
    related_resource_ids: list[str]
    sequence: int
    published: bool
    user_status: str | None = None
    related_resources: list[ResourceLinkOut] = Field(default_factory=list)


class LessonSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    title: str
    sequence: int
    published: bool
    user_status: str | None = None


class ModuleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_id: str
    title: str
    sequence: int
    lessons: list[LessonSummaryOut] = Field(default_factory=list)


class CourseSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    slug: str
    description: str
    category: str
    difficulty: str
    objectives: list[str]
    estimated_hours: int
    published: bool
    lesson_count: int = 0
    enrolled: bool = False
    completed_lessons: int = 0
    progress_percent: int = 0


class CourseDetailOut(CourseSummaryOut):
    modules: list[ModuleOut] = Field(default_factory=list)


class CourseCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    slug: str = Field(min_length=3, max_length=180)
    description: str = Field(min_length=10)
    category: str = Field(min_length=2, max_length=80)
    difficulty: DifficultyType = "beginner"
    objectives: list[str] = Field(default_factory=list)
    estimated_hours: int = Field(default=6, ge=1, le=500)
    published: bool = False


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=180)
    description: str | None = None
    category: str | None = None
    difficulty: DifficultyType | None = None
    objectives: list[str] | None = None
    estimated_hours: int | None = Field(default=None, ge=1, le=500)
    published: bool | None = None


class ModuleCreate(BaseModel):
    course_id: str
    title: str = Field(min_length=2, max_length=180)
    sequence: int = Field(ge=1)


class LessonCreate(BaseModel):
    module_id: str
    title: str = Field(min_length=2, max_length=200)
    content: str = Field(min_length=5)
    diagram_ascii: str = ""
    code_example: str = ""
    image_url: str = ""
    objectives: list[str] = Field(default_factory=list)
    knowledge_check: list[dict[str, Any]] = Field(default_factory=list)
    related_resource_ids: list[str] = Field(default_factory=list)
    sequence: int = Field(ge=1)
    published: bool = False


class LessonProgressUpdate(BaseModel):
    status: LessonStatus = "completed"


class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    course_id: str
    status: str
    enrolled_at: datetime


# ---------------------------------------------------------------------------
# Roadmaps
# ---------------------------------------------------------------------------

class RoadmapStageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    roadmap_id: str
    title: str
    description: str
    sequence: int
    prerequisites: list[str]
    recommended_lessons: list[str]
    linked_resource_ids: list[str]
    practical_assignment: str
    user_status: str = "not_started"
    linked_resources: list[ResourceLinkOut] = Field(default_factory=list)


class RoadmapOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    audience: str
    specialization: str
    description: str
    published: bool
    stages: list[RoadmapStageOut] = Field(default_factory=list)
    completed_stages: int = 0
    progress_percent: int = 0


class RoadmapCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    audience: str = Field(min_length=2, max_length=80)
    specialization: str = Field(min_length=2, max_length=100)
    description: str = Field(min_length=5)
    published: bool = False


class StageProgressUpdate(BaseModel):
    status: LessonStatus = "completed"


# ---------------------------------------------------------------------------
# Projects
# ---------------------------------------------------------------------------

class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    difficulty: str
    prerequisites: list[str]
    learning_objectives: list[str]
    architecture_overview: str
    stages: list[str]
    related_resource_id: str | None
    related_lesson_ids: list[str]
    published: bool
    related_resource: ResourceLinkOut | None = None
    user_status: str = "not_started"
    user_notes: str = ""


class ProjectCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: str = Field(min_length=5)
    difficulty: DifficultyType = "beginner"
    prerequisites: list[str] = Field(default_factory=list)
    learning_objectives: list[str] = Field(default_factory=list)
    architecture_overview: str = ""
    stages: list[str] = Field(default_factory=list)
    related_resource_id: str | None = None
    related_lesson_ids: list[str] = Field(default_factory=list)
    published: bool = False


class ProjectProgressUpdate(BaseModel):
    status: ProjectStatus
    notes: str | None = Field(default=None, max_length=4000)


# ---------------------------------------------------------------------------
# Assessments & Question Bank
# ---------------------------------------------------------------------------

class QuestionPublicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assessment_id: str
    question: str
    question_type: str
    options: list[str]
    difficulty: str


class QuestionAdminOut(QuestionPublicOut):
    correct_answer: str
    explanation: str


class AssessmentSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    category: str
    difficulty: str
    time_limit_min: int
    passing_score: int
    published: bool
    question_count: int = 0
    best_score: int | None = None
    attempt_count: int = 0


class AssessmentDetailOut(AssessmentSummaryOut):
    questions: list[QuestionPublicOut] = Field(default_factory=list)


class AssessmentSubmitRequest(BaseModel):
    answers: dict[str, str]
    duration_sec: int = Field(default=0, ge=0, le=14400)


class QuestionFeedback(BaseModel):
    question_id: str
    selected_answer: str
    correct_answer: str
    is_correct: bool
    explanation: str


class AssessmentResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    assessment_id: str
    assessment_title: str = ""
    score: int
    correct_count: int
    total_questions: int
    passed: bool
    attempt_number: int
    duration_sec: int
    completed_at: datetime
    feedback: list[QuestionFeedback] = Field(default_factory=list)


class AssessmentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: str = ""
    category: str = Field(min_length=2, max_length=80)
    difficulty: DifficultyType = "beginner"
    time_limit_min: int = Field(default=15, ge=1, le=180)
    passing_score: int = Field(default=70, ge=0, le=100)
    published: bool = False


class QuestionCreate(BaseModel):
    assessment_id: str
    question: str = Field(min_length=5)
    question_type: QuestionType = "mcq"
    options: list[str] = Field(min_length=2)
    correct_answer: str = Field(min_length=1, max_length=255)
    explanation: str = ""
    difficulty: DifficultyType = "beginner"


# ---------------------------------------------------------------------------
# Portfolio
# ---------------------------------------------------------------------------

class PortfolioItemCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: str = Field(min_length=5)
    item_type: PortfolioItemType = "project"
    skills: list[str] = Field(default_factory=list)
    visibility: VisibilityType = "private"
    documentation_url: str = Field(default="", max_length=512)
    evidence_metadata: dict[str, Any] = Field(default_factory=dict)


class PortfolioItemUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=180)
    description: str | None = None
    item_type: PortfolioItemType | None = None
    skills: list[str] | None = None
    visibility: VisibilityType | None = None
    documentation_url: str | None = Field(default=None, max_length=512)
    evidence_metadata: dict[str, Any] | None = None


class PortfolioItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    description: str
    item_type: str
    skills: list[str]
    visibility: str
    documentation_url: str
    evidence_metadata: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class PublicPortfolioOut(BaseModel):
    profile: ProfileOut
    items: list[PortfolioItemOut]
    completed_courses: list[str]
    completed_projects: list[str]
    passed_assessments: int


# ---------------------------------------------------------------------------
# Dashboard & Admin
# ---------------------------------------------------------------------------

class DashboardOut(BaseModel):
    user: UserOut
    enrolled_courses_count: int
    completed_courses_count: int
    completed_lessons_count: int
    pending_lessons_count: int
    overall_progress_percent: int
    active_projects_count: int
    completed_projects_count: int
    assessment_attempts_count: int
    average_assessment_score: float
    achievements: list[str]
    enrolled_courses: list[CourseSummaryOut]
    current_roadmap: RoadmapOut | None
    recent_assessment_results: list[AssessmentResultOut]
    active_projects: list[ProjectOut]
    recommended_courses: list[CourseSummaryOut]
    quick_resources: list[ResourceLinkOut]


class AdminUserRoleUpdate(BaseModel):
    role: RoleType | None = None
    is_active: bool | None = None


class AdminAnalyticsOut(BaseModel):
    total_users: int
    users_by_role: dict[str, int]
    total_courses: int
    published_courses: int
    total_lessons: int
    total_enrollments: int
    total_lesson_completions: int
    total_roadmaps: int
    total_projects: int
    total_assessments: int
    total_questions: int
    total_assessment_attempts: int
    average_assessment_score: float
    total_resource_links: int
    public_portfolio_items: int
    private_portfolio_items: int
