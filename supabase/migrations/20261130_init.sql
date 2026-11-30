-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. User Profiles & Clinical Roles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('patient', 'doctor', 'influencer', 'advisor')) DEFAULT 'patient',
  display_name TEXT NOT NULL,
  pcos_phenotypes TEXT[] DEFAULT '{}',
  verification_badge TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Short-Form Videos (Reels)
CREATE TABLE videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID REFERENCES profiles(id) NOT NULL,
  stream_playback_id TEXT NOT NULL,
  title TEXT NOT NULL,
  caption TEXT,
  category TEXT CHECK (category IN ('nutrition', 'movement', 'fertility', 'mental_health', 'myths')),
  evidence_type TEXT CHECK (evidence_type IN ('clinical_guidance', 'personal_experience')),
  target_phenotypes TEXT[] DEFAULT '{}',
  fact_checked_by UUID REFERENCES profiles(id),
  fact_check_note TEXT,
  routine_habit_tag TEXT,
  views_count INT DEFAULT 0,
  saves_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Irregular-Friendly Cycle & Symptom Logs
CREATE TABLE daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  log_date DATE NOT NULL,
  flow_intensity TEXT CHECK (flow_intensity IN ('none', 'spotting', 'light', 'medium', 'heavy')),
  bbt_celsius NUMERIC(4,2),
  symptoms TEXT[] DEFAULT '{}',
  habits_completed TEXT[] DEFAULT '{}',
  mood_score INT CHECK (mood_score BETWEEN 1 AND 5),
  UNIQUE(user_id, log_date)
);

-- 4. 21-Day Community Challenges
CREATE TABLE challenge_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  challenge_slug TEXT NOT NULL,
  current_streak INT DEFAULT 0,
  last_check_in DATE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, challenge_slug)
);

-- 5. Telehealth Consultations & OPD Summary Consent
CREATE TABLE consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES profiles(id) NOT NULL,
  doctor_id UUID REFERENCES profiles(id) NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  meeting_room_url TEXT,
  share_opd_summary BOOLEAN DEFAULT TRUE,
  status TEXT CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')) DEFAULT 'pending',
  amount_paid_paise INT NOT NULL
);

-- Row-Level Security (Strict Health Data Isolation)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles readable" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Videos readable by all" ON videos FOR SELECT USING (true);
CREATE POLICY "Verified creators insert videos" ON videos FOR INSERT WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "Advisors update fact checks" ON videos FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('advisor', 'doctor'))
);

CREATE POLICY "Users manage own health logs" ON daily_logs FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Doctors view consented OPD logs" ON daily_logs FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM consultations c
    WHERE c.patient_id = daily_logs.user_id
      AND c.doctor_id = auth.uid()
      AND c.share_opd_summary = TRUE
      AND c.status = 'confirmed'
  )
);

CREATE POLICY "Users manage own challenges" ON challenge_enrollments FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Participants view consultations" ON consultations FOR SELECT USING (
  auth.uid() = patient_id OR auth.uid() = doctor_id
);
