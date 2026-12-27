export type Role = "administrator" | "instructor" | "student" | "professional";
export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface Profile {
  id: string;
  user_id: string;
  display_name: string;
  experience_level: string;
  specialization: string;
  bio: string;
  portfolio_public: boolean;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  profile: Profile | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface ResourceLink {
  id: string;
  title: string;
  category: string;
  description: string;
  external_url: string;
  difficulty: Difficulty;
  related_course: string;
  learning_stage: string;
  published: boolean;
  created_at: string;
}

export interface CourseSummary {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  objectives: string[];
  estimated_hours: number;
  published: boolean;
  lesson_count: number;
  enrolled: boolean;
  completed_lessons: number;
  progress_percent: number;
}

export interface LessonSummary {
  id: string;
  module_id: string;
  title: string;
  sequence: number;
  published: boolean;
  user_status: string | null;
}

export interface Module {
  id: string;
  course_id: string;
  title: string;
  sequence: number;
  lessons: LessonSummary[];
}

export interface CourseDetail extends CourseSummary {
  modules: Module[];
}

export interface KnowledgeCheckItem {
  question: string;
  options: string[];
  correct_answer: string;
  explanation?: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  content: string;
  diagram_ascii: string;
  code_example: string;
  image_url: string;
  objectives: string[];
  knowledge_check: KnowledgeCheckItem[];
  related_resource_ids: string[];
  sequence: number;
  published: boolean;
  user_status: string | null;
  related_resources: ResourceLink[];
}

export interface RoadmapStage {
  id: string;
  roadmap_id: string;
  title: string;
  description: string;
  sequence: number;
  prerequisites: string[];
  recommended_lessons: string[];
  linked_resource_ids: string[];
  practical_assignment: string;
  user_status: string;
  linked_resources: ResourceLink[];
}

export interface Roadmap {
  id: string;
  title: string;
  audience: string;
  specialization: string;
  description: string;
  published: boolean;
  stages: RoadmapStage[];
  completed_stages: number;
  progress_percent: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  prerequisites: string[];
  learning_objectives: string[];
  architecture_overview: string;
  stages: string[];
  related_resource_id: string | null;
  related_lesson_ids: string[];
  published: boolean;
  related_resource: ResourceLink | null;
  user_status: string;
  user_notes: string;
}

export interface AssessmentSummary {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  time_limit_min: number;
  passing_score: number;
  published: boolean;
  question_count: number;
  best_score: number | null;
  attempt_count: number;
}

export interface QuestionPublic {
  id: string;
  assessment_id: string;
  question: string;
  question_type: string;
  options: string[];
  difficulty: Difficulty;
}

export interface AssessmentDetail extends AssessmentSummary {
  questions: QuestionPublic[];
}

export interface QuestionFeedback {
  question_id: string;
  selected_answer: string;
  correct_answer: string;
  is_correct: boolean;
  explanation: string;
}

export interface AssessmentResult {
  id: string;
  user_id: string;
  assessment_id: string;
  assessment_title: string;
  score: number;
  correct_count: number;
  total_questions: number;
  passed: boolean;
  attempt_number: number;
  duration_sec: number;
  completed_at: string;
  feedback: QuestionFeedback[];
}

export interface PortfolioItem {
  id: string;
  user_id: string;
  title: string;
  description: string;
  item_type: "project" | "course" | "roadmap" | "certificate" | "achievement";
  skills: string[];
  visibility: "public" | "private";
  documentation_url: string;
  evidence_metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PublicPortfolio {
  profile: Profile;
  items: PortfolioItem[];
  completed_courses: string[];
  completed_projects: string[];
  passed_assessments: number;
}

export interface DashboardData {
  user: User;
  enrolled_courses_count: number;
  completed_courses_count: number;
  completed_lessons_count: number;
  pending_lessons_count: number;
  overall_progress_percent: number;
  active_projects_count: number;
  completed_projects_count: number;
  assessment_attempts_count: number;
  average_assessment_score: number;
  achievements: string[];
  enrolled_courses: CourseSummary[];
  current_roadmap: Roadmap | null;
  recent_assessment_results: AssessmentResult[];
  active_projects: Project[];
  recommended_courses: CourseSummary[];
  quick_resources: ResourceLink[];
}

export interface AdminAnalytics {
  total_users: number;
  users_by_role: Record<string, number>;
  total_courses: number;
  published_courses: number;
  total_lessons: number;
  total_enrollments: number;
  total_lesson_completions: number;
  total_roadmaps: number;
  total_projects: number;
  total_assessments: number;
  total_questions: number;
  total_assessment_attempts: number;
  average_assessment_score: number;
  total_resource_links: number;
  public_portfolio_items: number;
  private_portfolio_items: number;
}
