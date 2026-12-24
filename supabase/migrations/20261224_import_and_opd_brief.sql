-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. User Profiles & Clinical Roles (Inclusive for All Women + PCOS Track)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('patient', 'doctor', 'influencer', 'advisor')) DEFAULT 'patient',
  display_name TEXT NOT NULL,
  reproductive_track TEXT CHECK (reproductive_track IN ('general_wellness', 'irregular_pcos', 'fertility_ovulation', 'pain_pms')) DEFAULT 'general_wellness',
  pcos_phenotypes TEXT[] DEFAULT '{}',
  verification_badge TEXT,
  medical_reg_number TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Short-Form Videos (Reels)
CREATE TABLE IF NOT EXISTS videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID REFERENCES profiles(id) NOT NULL,
  stream_playback_id TEXT NOT NULL,
  video_url TEXT,
  title TEXT NOT NULL,
  caption TEXT,
  category TEXT CHECK (category IN ('cycle_basics', 'nutrition', 'movement', 'fertility', 'mental_health', 'myths')),
  evidence_type TEXT CHECK (evidence_type IN ('clinical_guidance', 'personal_experience')),
  target_tracks TEXT[] DEFAULT '{"general_wellness","irregular_pcos"}',
  target_phenotypes TEXT[] DEFAULT '{}',
  fact_checked_by UUID REFERENCES profiles(id),
  fact_check_note TEXT,
  routine_habit_tag TEXT,
  views_count INT DEFAULT 0,
  saves_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Daily Reproductive & Symptom Logs (All Women + PCOS)
CREATE TABLE IF NOT EXISTS daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  log_date DATE NOT NULL,
  flow_intensity TEXT CHECK (flow_intensity IN ('none', 'spotting', 'light', 'medium', 'heavy')),
  energy_level INT CHECK (energy_level BETWEEN 1 AND 5) DEFAULT 3,
  bbt_celsius NUMERIC(4,2),
  symptoms TEXT[] DEFAULT '{}',
  habits_completed TEXT[] DEFAULT '{}',
  mood_score INT CHECK (mood_score BETWEEN 1 AND 5) DEFAULT 3,
  UNIQUE(user_id, log_date)
);

-- 4. Telehealth Consultations & OPD/Health Summary Consent
CREATE TABLE IF NOT EXISTS consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES profiles(id) NOT NULL,
  doctor_id UUID REFERENCES profiles(id) NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  meeting_room_url TEXT,
  share_opd_summary BOOLEAN DEFAULT TRUE,
  status TEXT CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')) DEFAULT 'pending',
  amount_paid_paise INT NOT NULL
);

-- 5. Beta User Feedback Loop
CREATE TABLE IF NOT EXISTS beta_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  screen_context TEXT DEFAULT 'general',
  rating INT CHECK (rating BETWEEN 1 AND 5) NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Competitor Import Jobs & Diff Previews
CREATE TABLE IF NOT EXISTS import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  source_app TEXT CHECK (source_app IN ('flo', 'clue', 'maya', 'csv', 'json', 'chat', 'lab_pdf', 'screenshot')) NOT NULL,
  status TEXT CHECK (status IN ('pending_review', 'applied', 'failed')) DEFAULT 'pending_review',
  raw_summary TEXT,
  parsed_rows_count INT DEFAULT 0,
  diff_preview JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Diagnostic Panels / Lab Markers
CREATE TABLE IF NOT EXISTS diagnostic_panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  source_import_id UUID REFERENCES import_jobs(id) ON DELETE SET NULL,
  panel_date DATE NOT NULL,
  panel_name TEXT NOT NULL,
  markers JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Stored 1-Page OPD & Pre-Consult Summaries (30-Min Workflow)
CREATE TABLE IF NOT EXISTS opd_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  consultation_id UUID REFERENCES consultations(id) ON DELETE SET NULL,
  status_label TEXT NOT NULL,
  headline TEXT NOT NULL,
  guidance TEXT NOT NULL,
  window_days INT DEFAULT 90,
  energy_score INT,
  flow_intensity TEXT,
  bbt_celsius NUMERIC(4,2),
  symptoms TEXT[] DEFAULT '{}',
  habits_snapshot TEXT[] DEFAULT '{}',
  summary_text TEXT NOT NULL,
  import_job_ids UUID[] DEFAULT '{}',
  sensitive_flags TEXT[] DEFAULT '{}',
  follow_up_questions TEXT[] DEFAULT '{}',
  suggested_tests TEXT[] DEFAULT '{}',
  target_consult_minutes INT DEFAULT 30,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE beta_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostic_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE opd_summaries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles readable" ON profiles;
CREATE POLICY "Public profiles readable" ON profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users update own profile" ON profiles;
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Videos readable by all" ON videos;
CREATE POLICY "Videos readable by all" ON videos FOR SELECT USING (true);

DROP POLICY IF EXISTS "Verified creators insert videos" ON videos;
CREATE POLICY "Verified creators insert videos" ON videos FOR INSERT WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Advisors update fact checks" ON videos;
CREATE POLICY "Advisors update fact checks" ON videos FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('advisor', 'doctor'))
);

DROP POLICY IF EXISTS "Users manage own health logs" ON daily_logs;
CREATE POLICY "Users manage own health logs" ON daily_logs FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Doctors view consented OPD logs" ON daily_logs;
CREATE POLICY "Doctors view consented OPD logs" ON daily_logs FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM consultations c
    WHERE c.patient_id = daily_logs.user_id
      AND c.doctor_id = auth.uid()
      AND c.share_opd_summary = TRUE
      AND c.status = 'confirmed'
  )
);

DROP POLICY IF EXISTS "Participants view consultations" ON consultations;
CREATE POLICY "Participants view consultations" ON consultations FOR SELECT USING (
  auth.uid() = patient_id OR auth.uid() = doctor_id
);

DROP POLICY IF EXISTS "Patients create consultations" ON consultations;
CREATE POLICY "Patients create consultations" ON consultations FOR INSERT WITH CHECK (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Anyone can submit beta feedback" ON beta_feedback;
CREATE POLICY "Anyone can submit beta feedback" ON beta_feedback FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Users manage own import jobs" ON import_jobs;
CREATE POLICY "Users manage own import jobs" ON import_jobs FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own diagnostic panels" ON diagnostic_panels;
CREATE POLICY "Users manage own diagnostic panels" ON diagnostic_panels FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Doctors view consented diagnostic panels" ON diagnostic_panels;
CREATE POLICY "Doctors view consented diagnostic panels" ON diagnostic_panels FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM consultations c
    WHERE c.patient_id = diagnostic_panels.user_id
      AND c.doctor_id = auth.uid()
      AND c.share_opd_summary = TRUE
      AND c.status = 'confirmed'
  )
);

DROP POLICY IF EXISTS "Users manage own OPD summaries" ON opd_summaries;
CREATE POLICY "Users manage own OPD summaries" ON opd_summaries FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Doctors view consented OPD summaries" ON opd_summaries;
CREATE POLICY "Doctors view consented OPD summaries" ON opd_summaries FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM consultations c
    WHERE c.patient_id = opd_summaries.user_id
      AND c.doctor_id = auth.uid()
      AND c.share_opd_summary = TRUE
      AND c.status = 'confirmed'
  )
);