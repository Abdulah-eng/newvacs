-- =============================================================================
-- VACS Phase 4 Migration
-- Run in Supabase Dashboard -> SQL Editor (Project: thwilffcjuzvsaegkqex)
-- Idempotent migration: safe to run multiple times without dropping existing data.
-- =============================================================================

-- 1. CASES REFERENCE TABLE (45 clinic cases across Weeks 1-5)
CREATE TABLE IF NOT EXISTS cases (
  id             TEXT PRIMARY KEY,
  week_number    INT NOT NULL CHECK (week_number BETWEEN 1 AND 5),
  patient_key    TEXT NOT NULL CHECK (patient_key IN ('A', 'B', 'C')),
  patient_id     TEXT NOT NULL,
  patient_name   TEXT NOT NULL,
  visit_day      TEXT NOT NULL CHECK (visit_day IN ('tue', 'wed', 'thu')),
  rubric_key     TEXT NOT NULL,
  title          TEXT NOT NULL,
  disease_focus  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO cases (id, week_number, patient_key, patient_id, patient_name, visit_day, rubric_key, title, disease_focus)
VALUES
  -- Week 1
  ('maria-tue', 1, 'A', 'maria', 'Maria Gonzalez', 'tue', 'Week1_Patient_A_Tuesday', 'Week 1 · Maria Gonzalez (Tuesday)', 'HTN + T2DM'),
  ('maria-wed', 1, 'A', 'maria', 'Maria Gonzalez', 'wed', 'Week1_Patient_A_Wednesday', 'Week 1 · Maria Gonzalez (Wednesday)', 'HTN + T2DM'),
  ('maria-thu', 1, 'A', 'maria', 'Maria Gonzalez', 'thu', 'Week1_Patient_A_Thursday', 'Week 1 · Maria Gonzalez (Thursday)', 'HTN + T2DM'),
  ('james-tue', 1, 'B', 'james', 'James Wilson', 'tue', 'Week1_Patient_B_Tuesday', 'Week 1 · James Wilson (Tuesday)', 'T2DM + HTN'),
  ('james-wed', 1, 'B', 'james', 'James Wilson', 'wed', 'Week1_Patient_B_Wednesday', 'Week 1 · James Wilson (Wednesday)', 'T2DM + HTN'),
  ('james-thu', 1, 'B', 'james', 'James Wilson', 'thu', 'Week1_Patient_B_Thursday', 'Week 1 · James Wilson (Thursday)', 'T2DM + HTN'),
  ('linda-tue', 1, 'C', 'linda', 'Linda Martinez', 'tue', 'Week1_Patient_C_Tuesday', 'Week 1 · Linda Martinez (Tuesday)', 'T2DM + CKD + prior MI'),
  ('linda-wed', 1, 'C', 'linda', 'Linda Martinez', 'wed', 'Week1_Patient_C_Wednesday', 'Week 1 · Linda Martinez (Wednesday)', 'T2DM + CKD + prior MI'),
  ('linda-thu', 1, 'C', 'linda', 'Linda Martinez', 'thu', 'Week1_Patient_C_Thursday', 'Week 1 · Linda Martinez (Thursday)', 'T2DM + CKD + prior MI'),
  -- Week 2
  ('w2-michael-tue', 2, 'A', 'michael', 'Michael Turner', 'tue', 'Week2_Patient_A_Tuesday', 'Week 2 · Michael Turner (Tuesday)', 'HTN + HLD + CKD G2A2'),
  ('w2-michael-wed', 2, 'A', 'michael', 'Michael Turner', 'wed', 'Week2_Patient_A_Wednesday', 'Week 2 · Michael Turner (Wednesday)', 'HTN + HLD + CKD G2A2'),
  ('w2-michael-thu', 2, 'A', 'michael', 'Michael Turner', 'thu', 'Week2_Patient_A_Thursday', 'Week 2 · Michael Turner (Thursday)', 'HTN + HLD + CKD G2A2'),
  ('w2-angela-tue', 2, 'B', 'angela', 'Angela Rodriguez', 'tue', 'Week2_Patient_B_Tuesday', 'Week 2 · Angela Rodriguez (Tuesday)', 'HLD + CKD G3a'),
  ('w2-angela-wed', 2, 'B', 'angela', 'Angela Rodriguez', 'wed', 'Week2_Patient_B_Wednesday', 'Week 2 · Angela Rodriguez (Wednesday)', 'HLD + CKD G3a'),
  ('w2-angela-thu', 2, 'B', 'angela', 'Angela Rodriguez', 'thu', 'Week2_Patient_B_Thursday', 'Week 2 · Angela Rodriguez (Thursday)', 'HLD + CKD G3a'),
  ('w2-david-tue', 2, 'C', 'david', 'David Chen', 'tue', 'Week2_Patient_C_Tuesday', 'Week 2 · David Chen (Tuesday)', 'T2DM + CKD G3bA3'),
  ('w2-david-wed', 2, 'C', 'david', 'David Chen', 'wed', 'Week2_Patient_C_Wednesday', 'Week 2 · David Chen (Wednesday)', 'T2DM + CKD G3bA3'),
  ('w2-david-thu', 2, 'C', 'david', 'David Chen', 'thu', 'Week2_Patient_C_Thursday', 'Week 2 · David Chen (Thursday)', 'T2DM + CKD G3bA3'),
  -- Week 3
  ('w3-sarah_t-tue', 3, 'A', 'sarah_t', 'Sarah Thompson', 'tue', 'Week3_Patient_A_Tuesday', 'Week 3 · Sarah Thompson (Tuesday)', 'Moderate Persistent Asthma'),
  ('w3-sarah_t-wed', 3, 'A', 'sarah_t', 'Sarah Thompson', 'wed', 'Week3_Patient_A_Wednesday', 'Week 3 · Sarah Thompson (Wednesday)', 'Moderate Persistent Asthma'),
  ('w3-sarah_t-thu', 3, 'A', 'sarah_t', 'Sarah Thompson', 'thu', 'Week3_Patient_A_Thursday', 'Week 3 · Sarah Thompson (Thursday)', 'Moderate Persistent Asthma'),
  ('w3-bob_j-tue', 3, 'B', 'bob_j', 'Robert "Bob" Jenkins', 'tue', 'Week3_Patient_B_Tuesday', 'Week 3 · Robert "Bob" Jenkins (Tuesday)', 'COPD + HTN + HLD'),
  ('w3-bob_j-wed', 3, 'B', 'bob_j', 'Robert "Bob" Jenkins', 'wed', 'Week3_Patient_B_Wednesday', 'Week 3 · Robert "Bob" Jenkins (Wednesday)', 'COPD + HTN + HLD'),
  ('w3-bob_j-thu', 3, 'B', 'bob_j', 'Robert "Bob" Jenkins', 'thu', 'Week3_Patient_B_Thursday', 'Week 3 · Robert "Bob" Jenkins (Thursday)', 'COPD + HTN + HLD'),
  ('w3-maria_t-tue', 3, 'C', 'maria_t', 'Maria Thompson', 'tue', 'Week3_Patient_C_Tuesday', 'Week 3 · Maria Thompson (Tuesday)', 'Asthma-COPD Overlap (ACO)'),
  ('w3-maria_t-wed', 3, 'C', 'maria_t', 'Maria Thompson', 'wed', 'Week3_Patient_C_Wednesday', 'Week 3 · Maria Thompson (Wednesday)', 'Asthma-COPD Overlap (ACO)'),
  ('w3-maria_t-thu', 3, 'C', 'maria_t', 'Maria Thompson', 'thu', 'Week3_Patient_C_Thursday', 'Week 3 · Maria Thompson (Thursday)', 'Asthma-COPD Overlap (ACO)'),
  -- Week 4
  ('w4-michael_t4-tue', 4, 'A', 'michael_t4', 'Michael Thompson', 'tue', 'Week4_Patient_A_Tuesday', 'Week 4 · Michael Thompson (Tuesday)', 'HFrEF'),
  ('w4-michael_t4-wed', 4, 'A', 'michael_t4', 'Michael Thompson', 'wed', 'Week4_Patient_A_Wednesday', 'Week 4 · Michael Thompson (Wednesday)', 'HFrEF'),
  ('w4-michael_t4-thu', 4, 'A', 'michael_t4', 'Michael Thompson', 'thu', 'Week4_Patient_A_Thursday', 'Week 4 · Michael Thompson (Thursday)', 'HFrEF'),
  ('w4-angela_b-tue', 4, 'B', 'angela_b', 'Angela Brooks', 'tue', 'Week4_Patient_B_Tuesday', 'Week 4 · Angela Brooks (Tuesday)', 'HFrEF + AFib'),
  ('w4-angela_b-wed', 4, 'B', 'angela_b', 'Angela Brooks', 'wed', 'Week4_Patient_B_Wednesday', 'Week 4 · Angela Brooks (Wednesday)', 'HFrEF + AFib'),
  ('w4-angela_b-thu', 4, 'B', 'angela_b', 'Angela Brooks', 'thu', 'Week4_Patient_B_Thursday', 'Week 4 · Angela Brooks (Thursday)', 'HFrEF + AFib'),
  ('w4-robert_j4-tue', 4, 'C', 'robert_j4', 'Robert Jenkins', 'tue', 'Week4_Patient_C_Tuesday', 'Week 4 · Robert Jenkins (Tuesday)', 'HFrEF + AFib + CKD + T2DM'),
  ('w4-robert_j4-wed', 4, 'C', 'robert_j4', 'Robert Jenkins', 'wed', 'Week4_Patient_C_Wednesday', 'Week 4 · Robert Jenkins (Wednesday)', 'HFrEF + AFib + CKD + T2DM'),
  ('w4-robert_j4-thu', 4, 'C', 'robert_j4', 'Robert Jenkins', 'thu', 'Week4_Patient_C_Thursday', 'Week 4 · Robert Jenkins (Thursday)', 'HFrEF + AFib + CKD + T2DM'),
  -- Week 5
  ('w5-sarah_m-tue', 5, 'A', 'sarah_m', 'Sarah Mitchell', 'tue', 'Week5_Patient_A_Tuesday', 'Week 5 · Sarah Mitchell (Tuesday)', 'MDD + GAD + Tobacco'),
  ('w5-sarah_m-wed', 5, 'A', 'sarah_m', 'Sarah Mitchell', 'wed', 'Week5_Patient_A_Wednesday', 'Week 5 · Sarah Mitchell (Wednesday)', 'MDD + GAD + Tobacco'),
  ('w5-sarah_m-thu', 5, 'A', 'sarah_m', 'Sarah Mitchell', 'thu', 'Week5_Patient_A_Thursday', 'Week 5 · Sarah Mitchell (Thursday)', 'MDD + GAD + Tobacco'),
  ('w5-jessica_r-tue', 5, 'B', 'jessica_r', 'Jessica Ramirez', 'tue', 'Week5_Patient_B_Tuesday', 'Week 5 · Jessica Ramirez (Tuesday)', 'MDD + GAD + Nonadherence'),
  ('w5-jessica_r-wed', 5, 'B', 'jessica_r', 'Jessica Ramirez', 'wed', 'Week5_Patient_B_Wednesday', 'Week 5 · Jessica Ramirez (Wednesday)', 'MDD + GAD + Nonadherence'),
  ('w5-jessica_r-thu', 5, 'B', 'jessica_r', 'Jessica Ramirez', 'thu', 'Week5_Patient_B_Thursday', 'Week 5 · Jessica Ramirez (Thursday)', 'MDD + GAD + Nonadherence'),
  ('w5-david_c-tue', 5, 'C', 'david_c', 'David Carter', 'tue', 'Week5_Patient_C_Tuesday', 'Week 5 · David Carter (Tuesday)', 'Treatment-Resistant MDD + Severe GAD'),
  ('w5-david_c-wed', 5, 'C', 'david_c', 'David Carter', 'wed', 'Week5_Patient_C_Wednesday', 'Week 5 · David Carter (Wednesday)', 'Treatment-Resistant MDD + Severe GAD'),
  ('w5-david_c-thu', 5, 'C', 'david_c', 'David Carter', 'thu', 'Week5_Patient_C_Thursday', 'Week 5 · David Carter (Thursday)', 'Treatment-Resistant MDD + Severe GAD')
ON CONFLICT (id) DO UPDATE SET
  week_number   = EXCLUDED.week_number,
  patient_key   = EXCLUDED.patient_key,
  patient_id    = EXCLUDED.patient_id,
  patient_name  = EXCLUDED.patient_name,
  visit_day     = EXCLUDED.visit_day,
  rubric_key    = EXCLUDED.rubric_key,
  title         = EXCLUDED.title,
  disease_focus = EXCLUDED.disease_focus;

-- 2. SOAP SUBMISSIONS: cohort, case, week_number, attempt_number, status, resubmission_status
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS case_id TEXT REFERENCES cases(id) ON DELETE SET NULL;
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS cohort_id UUID REFERENCES cohorts(id) ON DELETE SET NULL;
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS week_number INT;
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS attempt_number INT NOT NULL DEFAULT 1;
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'draft';
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS resubmission_status TEXT NOT NULL DEFAULT 'initial';
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS is_latest BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE soap_submissions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Drop old single-attempt unique constraint if present and enforce unique per attempt
ALTER TABLE soap_submissions
  DROP CONSTRAINT IF EXISTS soap_submissions_user_id_week_id_patient_id_visit_day_key;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'soap_submissions_unique_attempt'
  ) THEN
    ALTER TABLE soap_submissions
      ADD CONSTRAINT soap_submissions_unique_attempt
      UNIQUE (user_id, week_id, patient_id, visit_day, attempt_number);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'soap_submissions_status_check'
  ) THEN
    ALTER TABLE soap_submissions
      ADD CONSTRAINT soap_submissions_status_check
      CHECK (status IN ('draft', 'submitted', 'graded', 'resubmitted', 'needs_support'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'soap_submissions_resub_check'
  ) THEN
    ALTER TABLE soap_submissions
      ADD CONSTRAINT soap_submissions_resub_check
      CHECK (resubmission_status IN ('initial', 'resubmitted', 'not_required'));
  END IF;
END $$;

-- Backfill existing soap_submissions
UPDATE soap_submissions s
SET
  week_number = w.week_number,
  case_id = COALESCE(
    s.case_id,
    CASE
      WHEN w.week_number = 1 THEN s.patient_id || '-' || s.visit_day
      ELSE 'w' || w.week_number || '-' || s.patient_id || '-' || s.visit_day
    END
  ),
  cohort_id = COALESCE(
    s.cohort_id,
    (SELECT cm.cohort_id FROM cohort_members cm WHERE cm.user_id = s.user_id ORDER BY cm.enrolled_at DESC LIMIT 1)
  ),
  status = CASE
    WHEN EXISTS (SELECT 1 FROM soap_grades g WHERE g.soap_id = s.id) THEN 'graded'
    ELSE s.status
  END
FROM weeks w
WHERE w.id = s.week_id;

DROP TRIGGER IF EXISTS trg_soap_submissions_updated_at ON soap_submissions;
CREATE TRIGGER trg_soap_submissions_updated_at
  BEFORE UPDATE ON soap_submissions
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

CREATE INDEX IF NOT EXISTS idx_soap_submissions_cohort ON soap_submissions(cohort_id);
CREATE INDEX IF NOT EXISTS idx_soap_submissions_case ON soap_submissions(case_id);
CREATE INDEX IF NOT EXISTS idx_soap_submissions_status ON soap_submissions(status);
CREATE INDEX IF NOT EXISTS idx_soap_submissions_submitted_at ON soap_submissions(submitted_at DESC);

-- 3. SOAP GRADES: explicit rubric_scores, grade_band, passing, rubric metadata
ALTER TABLE soap_grades ADD COLUMN IF NOT EXISTS rubric_scores JSONB;
ALTER TABLE soap_grades ADD COLUMN IF NOT EXISTS grade_band TEXT;
ALTER TABLE soap_grades ADD COLUMN IF NOT EXISTS passing BOOLEAN;
ALTER TABLE soap_grades ADD COLUMN IF NOT EXISTS rubric_key TEXT;
ALTER TABLE soap_grades ADD COLUMN IF NOT EXISTS rubric_total_items INT;

-- 4. PERMISSIONS & RLS HARDENING
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_admin_or_school()
RETURNS BOOLEAN AS $$
  SELECT get_my_role() IN ('internal_admin', 'developer', 'school_admin');
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- cases: readable by any authenticated user, writable only by admins
DROP POLICY IF EXISTS "cases_select_auth" ON cases;
CREATE POLICY "cases_select_auth" ON cases FOR SELECT
  USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "cases_admin_write" ON cases;
CREATE POLICY "cases_admin_write" ON cases FOR ALL
  USING (is_admin());

-- soap_submissions: students see/edit only their own; admins/school_admins see all
DROP POLICY IF EXISTS "soap_sub_own" ON soap_submissions;
CREATE POLICY "soap_sub_own" ON soap_submissions FOR SELECT
  USING (user_id = auth.uid() OR is_admin_or_school());
DROP POLICY IF EXISTS "soap_sub_insert" ON soap_submissions;
CREATE POLICY "soap_sub_insert" ON soap_submissions FOR INSERT
  WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "soap_sub_update_own" ON soap_submissions;
CREATE POLICY "soap_sub_update_own" ON soap_submissions FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "soap_sub_admin_all" ON soap_submissions;
CREATE POLICY "soap_sub_admin_all" ON soap_submissions FOR ALL
  USING (is_admin());

-- soap_grades: students can ONLY read their own grades (never self-write); admins manage all
DROP POLICY IF EXISTS "soap_grades_own" ON soap_grades;
CREATE POLICY "soap_grades_own" ON soap_grades FOR SELECT
  USING (
    soap_id IN (SELECT id FROM soap_submissions WHERE user_id = auth.uid())
    OR is_admin_or_school()
  );
DROP POLICY IF EXISTS "soap_grades_admin_write" ON soap_grades;
CREATE POLICY "soap_grades_admin_write" ON soap_grades FOR ALL
  USING (is_admin());

-- quiz_attempts: allow student UPDATE on their own attempt (needed by submitQuizAttempt)
DROP POLICY IF EXISTS "quiz_attempts_update_own" ON quiz_attempts;
CREATE POLICY "quiz_attempts_update_own" ON quiz_attempts FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- quiz_question_results & hidden_info_logs: include school_admin read access
DROP POLICY IF EXISTS "qqr_select" ON quiz_question_results;
CREATE POLICY "qqr_select" ON quiz_question_results FOR SELECT
  USING (
    attempt_id IN (SELECT id FROM quiz_attempts WHERE user_id = auth.uid())
    OR is_admin_or_school()
  );

DROP POLICY IF EXISTS "hil_select" ON hidden_info_logs;
CREATE POLICY "hil_select" ON hidden_info_logs FOR SELECT
  USING (
    interview_id IN (SELECT id FROM patient_interviews WHERE user_id = auth.uid())
    OR is_admin_or_school()
  );

-- journal_club_submissions & grades: allow student update + school_admin read
DROP POLICY IF EXISTS "jcs_update_own" ON journal_club_submissions;
CREATE POLICY "jcs_update_own" ON journal_club_submissions FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "jcg_own" ON journal_club_grades;
CREATE POLICY "jcg_own" ON journal_club_grades FOR SELECT
  USING (
    submission_id IN (SELECT id FROM journal_club_submissions WHERE user_id = auth.uid())
    OR is_admin_or_school()
  );

-- weekly_summaries & cumulative_summaries: allow student upsert/update on own records
DROP POLICY IF EXISTS "ws_insert_own" ON weekly_summaries;
CREATE POLICY "ws_insert_own" ON weekly_summaries FOR INSERT
  WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "ws_update_own" ON weekly_summaries;
CREATE POLICY "ws_update_own" ON weekly_summaries FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "cs_insert_own" ON cumulative_summaries;
CREATE POLICY "cs_insert_own" ON cumulative_summaries FOR INSERT
  WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "cs_update_own" ON cumulative_summaries;
CREATE POLICY "cs_update_own" ON cumulative_summaries FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
