-- SILOGENIX V1 Education Platform - PostgreSQL Schema
-- Independent database exclusively for learn.silogenix.com / api.silogenix.com
-- Does NOT touch or depend on the existing static site (silogenix.github.io).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enumerations (CHECK constraints for maximum portability across PG/Supabase)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(32) NOT NULL DEFAULT 'student'
                    CHECK (role IN ('administrator', 'instructor', 'student', 'professional')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      VARCHAR(255) NOT NULL UNIQUE,
    expires_at      TIMESTAMPTZ NOT NULL,
    used_at         TIMESTAMPTZ NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens(user_id);

CREATE TABLE IF NOT EXISTS profiles (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    display_name      VARCHAR(120) NOT NULL,
    experience_level  VARCHAR(40) NOT NULL DEFAULT 'beginner'
                      CHECK (experience_level IN ('student', 'beginner', 'intermediate', 'advanced', 'principal')),
    specialization    VARCHAR(100) NOT NULL DEFAULT 'RTL Design',
    bio               TEXT NOT NULL DEFAULT '',
    portfolio_public  BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_links (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(160) NOT NULL,
    category        VARCHAR(80) NOT NULL,
    description     TEXT NOT NULL,
    external_url    VARCHAR(512) NOT NULL UNIQUE,
    difficulty      VARCHAR(32) NOT NULL DEFAULT 'beginner'
                    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    related_course  VARCHAR(160) NOT NULL DEFAULT '',
    learning_stage  VARCHAR(100) NOT NULL DEFAULT '',
    published       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_resource_links_cat ON resource_links(category);
CREATE INDEX IF NOT EXISTS idx_resource_links_pub ON resource_links(published);

CREATE TABLE IF NOT EXISTS courses (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(180) NOT NULL,
    slug            VARCHAR(180) NOT NULL UNIQUE,
    description     TEXT NOT NULL,
    category        VARCHAR(80) NOT NULL,
    difficulty      VARCHAR(32) NOT NULL DEFAULT 'beginner'
                    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    objectives      JSONB NOT NULL DEFAULT '[]'::jsonb,
    estimated_hours INTEGER NOT NULL DEFAULT 6 CHECK (estimated_hours > 0),
    published       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category);
CREATE INDEX IF NOT EXISTS idx_courses_published ON courses(published);

CREATE TABLE IF NOT EXISTS modules (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id       UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title           VARCHAR(180) NOT NULL,
    sequence        INTEGER NOT NULL CHECK (sequence >= 1),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (course_id, sequence)
);
CREATE INDEX IF NOT EXISTS idx_modules_course ON modules(course_id);

CREATE TABLE IF NOT EXISTS lessons (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id            UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    title                VARCHAR(200) NOT NULL,
    content              TEXT NOT NULL,
    diagram_ascii        TEXT NOT NULL DEFAULT '',
    code_example         TEXT NOT NULL DEFAULT '',
    image_url            VARCHAR(512) NOT NULL DEFAULT '',
    objectives           JSONB NOT NULL DEFAULT '[]'::jsonb,
    knowledge_check      JSONB NOT NULL DEFAULT '[]'::jsonb,
    related_resource_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    sequence             INTEGER NOT NULL CHECK (sequence >= 1),
    published            BOOLEAN NOT NULL DEFAULT FALSE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (module_id, sequence)
);
CREATE INDEX IF NOT EXISTS idx_lessons_module ON lessons(module_id);
CREATE INDEX IF NOT EXISTS idx_lessons_published ON lessons(published);

CREATE TABLE IF NOT EXISTS enrollments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id       UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    status          VARCHAR(32) NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'completed', 'paused')),
    enrolled_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON enrollments(course_id);

CREATE TABLE IF NOT EXISTS lesson_progress (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id       UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    status          VARCHAR(32) NOT NULL DEFAULT 'completed'
                    CHECK (status IN ('in_progress', 'completed')),
    completed_at    TIMESTAMPTZ NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, lesson_id)
);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON lesson_progress(user_id);

CREATE TABLE IF NOT EXISTS roadmaps (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(180) NOT NULL UNIQUE,
    audience        VARCHAR(80) NOT NULL,
    specialization  VARCHAR(100) NOT NULL,
    description     TEXT NOT NULL,
    published       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roadmap_stages (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    roadmap_id           UUID NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
    title                VARCHAR(180) NOT NULL,
    description          TEXT NOT NULL DEFAULT '',
    sequence             INTEGER NOT NULL CHECK (sequence >= 1),
    prerequisites        JSONB NOT NULL DEFAULT '[]'::jsonb,
    recommended_lessons  JSONB NOT NULL DEFAULT '[]'::jsonb,
    linked_resource_ids  JSONB NOT NULL DEFAULT '[]'::jsonb,
    practical_assignment TEXT NOT NULL DEFAULT '',
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (roadmap_id, sequence)
);
CREATE INDEX IF NOT EXISTS idx_roadmap_stages_roadmap ON roadmap_stages(roadmap_id);

CREATE TABLE IF NOT EXISTS roadmap_stage_progress (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    stage_id        UUID NOT NULL REFERENCES roadmap_stages(id) ON DELETE CASCADE,
    status          VARCHAR(32) NOT NULL DEFAULT 'in_progress'
                    CHECK (status IN ('in_progress', 'completed')),
    completed_at    TIMESTAMPTZ NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, stage_id)
);
CREATE INDEX IF NOT EXISTS idx_stage_progress_user ON roadmap_stage_progress(user_id);

CREATE TABLE IF NOT EXISTS projects (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title                 VARCHAR(180) NOT NULL UNIQUE,
    description           TEXT NOT NULL,
    difficulty            VARCHAR(32) NOT NULL DEFAULT 'beginner'
                          CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    prerequisites         JSONB NOT NULL DEFAULT '[]'::jsonb,
    learning_objectives   JSONB NOT NULL DEFAULT '[]'::jsonb,
    architecture_overview TEXT NOT NULL DEFAULT '',
    stages                JSONB NOT NULL DEFAULT '[]'::jsonb,
    related_resource_id   UUID NULL REFERENCES resource_links(id) ON DELETE SET NULL,
    related_lesson_ids    JSONB NOT NULL DEFAULT '[]'::jsonb,
    published             BOOLEAN NOT NULL DEFAULT FALSE,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_projects_difficulty ON projects(difficulty);

CREATE TABLE IF NOT EXISTS project_progress (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    status          VARCHAR(32) NOT NULL DEFAULT 'not_started'
                    CHECK (status IN ('not_started', 'in_progress', 'completed')),
    notes           TEXT NOT NULL DEFAULT '',
    completed_at    TIMESTAMPTZ NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, project_id)
);
CREATE INDEX IF NOT EXISTS idx_project_progress_user ON project_progress(user_id);

CREATE TABLE IF NOT EXISTS assessments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(180) NOT NULL UNIQUE,
    description     TEXT NOT NULL DEFAULT '',
    category        VARCHAR(80) NOT NULL,
    difficulty      VARCHAR(32) NOT NULL DEFAULT 'beginner'
                    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    time_limit_min  INTEGER NOT NULL DEFAULT 15 CHECK (time_limit_min > 0),
    passing_score   INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 0 AND 100),
    published       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_assessments_category ON assessments(category);

CREATE TABLE IF NOT EXISTS questions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id   UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    question        TEXT NOT NULL,
    question_type   VARCHAR(40) NOT NULL DEFAULT 'mcq'
                    CHECK (question_type IN ('mcq', 'code_reading', 'output_prediction', 'scenario')),
    options         JSONB NOT NULL DEFAULT '[]'::jsonb,
    correct_answer  VARCHAR(255) NOT NULL,
    explanation     TEXT NOT NULL DEFAULT '',
    difficulty      VARCHAR(32) NOT NULL DEFAULT 'beginner'
                    CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_questions_assessment ON questions(assessment_id);

CREATE TABLE IF NOT EXISTS assessment_results (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessment_id   UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    score           INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
    correct_count   INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 0,
    passed          BOOLEAN NOT NULL DEFAULT FALSE,
    attempt_number  INTEGER NOT NULL CHECK (attempt_number >= 1),
    answers_json    JSONB NOT NULL DEFAULT '{}'::jsonb,
    duration_sec    INTEGER NOT NULL DEFAULT 0,
    completed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_assessment_results_user ON assessment_results(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_results_assessment ON assessment_results(assessment_id);

CREATE TABLE IF NOT EXISTS portfolio_items (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title             VARCHAR(180) NOT NULL,
    description       TEXT NOT NULL,
    item_type         VARCHAR(40) NOT NULL DEFAULT 'project'
                      CHECK (item_type IN ('project', 'course', 'roadmap', 'certificate', 'achievement')),
    skills            JSONB NOT NULL DEFAULT '[]'::jsonb,
    visibility        VARCHAR(16) NOT NULL DEFAULT 'private'
                      CHECK (visibility IN ('public', 'private')),
    documentation_url VARCHAR(512) NOT NULL DEFAULT '',
    evidence_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portfolio_items_user ON portfolio_items(user_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_items_visibility ON portfolio_items(visibility);

-- Updated-at trigger helper
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'users','profiles','resource_links','courses','modules','lessons',
        'enrollments','lesson_progress','roadmaps','roadmap_stages',
        'roadmap_stage_progress','projects','project_progress','assessments',
        'questions','portfolio_items'
    ] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I;', tbl, tbl);
        EXECUTE format(
            'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
            tbl, tbl
        );
    END LOOP;
END $$;
