-- SILOGENIX V1 - Row-Level Security (RLS) Policies for PostgreSQL / Supabase
-- Private-by-default policy model. Apply after schema_postgres.sql.

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE roadmap_stage_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

-- Public catalog read policies (published items only)
CREATE POLICY courses_public_read ON courses FOR SELECT USING (published = TRUE);
CREATE POLICY lessons_public_read ON lessons FOR SELECT USING (published = TRUE);
CREATE POLICY roadmaps_public_read ON roadmaps FOR SELECT USING (published = TRUE);
CREATE POLICY resources_public_read ON resource_links FOR SELECT USING (published = TRUE);
CREATE POLICY projects_public_read ON projects FOR SELECT USING (published = TRUE);
CREATE POLICY assessments_public_read ON assessments FOR SELECT USING (published = TRUE);

-- User-owned private data (using auth.uid() when hosted on Supabase)
CREATE POLICY profiles_owner_rw ON profiles
    FOR ALL USING (user_id = auth.uid() OR portfolio_public = TRUE)
    WITH CHECK (user_id = auth.uid());

CREATE POLICY enrollments_owner_rw ON enrollments
    FOR ALL USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY lesson_progress_owner_rw ON lesson_progress
    FOR ALL USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY stage_progress_owner_rw ON roadmap_stage_progress
    FOR ALL USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY project_progress_owner_rw ON project_progress
    FOR ALL USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

CREATE POLICY assessment_results_owner_rw ON assessment_results
    FOR ALL USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Portfolio items: private by default; only explicitly public items are readable by others
CREATE POLICY portfolio_read_public_or_owner ON portfolio_items
    FOR SELECT USING (visibility = 'public' OR user_id = auth.uid());

CREATE POLICY portfolio_owner_write ON portfolio_items
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY portfolio_owner_update ON portfolio_items
    FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY portfolio_owner_delete ON portfolio_items
    FOR DELETE USING (user_id = auth.uid());
