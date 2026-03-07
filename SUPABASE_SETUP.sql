-- ============================================================
-- DentaCare OPD - COMPLETE SUPABASE SETUP
-- Run this ENTIRE file in Supabase SQL Editor
-- Dashboard → SQL Editor → New Query → Paste → Run
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- DROP existing tables (clean slate - comment out if re-running)
-- ============================================================
DROP TABLE IF EXISTS ai_chat_messages CASCADE;
DROP TABLE IF EXISTS file_uploads CASCADE;
DROP TABLE IF EXISTS patient_queries CASCADE;
DROP TABLE IF EXISTS approvals CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS dental_charts CASCADE;
DROP TABLE IF EXISTS queue_entries CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS consents CASCADE;
DROP TABLE IF EXISTS investigations CASCADE;
DROP TABLE IF EXISTS prescription_drugs CASCADE;
DROP TABLE IF EXISTS prescriptions CASCADE;
DROP TABLE IF EXISTS treatment_steps CASCADE;
DROP TABLE IF EXISTS treatment_plans CASCADE;
DROP TABLE IF EXISTS diagnosis_entries CASCADE;
DROP TABLE IF EXISTS diagnoses CASCADE;
DROP TABLE IF EXISTS clinical_examinations CASCADE;
DROP TABLE IF EXISTS case_histories CASCADE;
DROP TABLE IF EXISTS vital_signs CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP SEQUENCE IF EXISTS uhid_seq;

-- ============================================================
-- 1. PROFILES (extends Supabase auth.users)
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'patient' CHECK (role IN (
    'patient', 'reception', 'op_incharge', 'junior_resident',
    'senior_resident', 'asst_professor', 'assoc_professor',
    'hod', 'radiology'
  )),
  department TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. PATIENTS
-- ============================================================
CREATE SEQUENCE uhid_seq START 1;

CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  uhid TEXT UNIQUE NOT NULL DEFAULT '',
  first_name TEXT NOT NULL,
  last_name TEXT,
  dob DATE,
  age INTEGER,
  gender TEXT NOT NULL DEFAULT 'M' CHECK (gender IN ('M', 'F', 'O')),
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  blood_group TEXT CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  occupation TEXT,
  marital_status TEXT,
  department TEXT,
  chief_complaint TEXT,
  referred_by TEXT,
  allergies JSONB DEFAULT '[]'::jsonb,
  medical_history JSONB DEFAULT '{}'::jsonb,
  emergency_contact JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'draft' CHECK (status IN (
    'draft','review','pending','approved','consented',
    'treatment','completed','closed','rejected'
  )),
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  assigned_to_name TEXT,
  last_visit DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION generate_uhid()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.uhid IS NULL OR NEW.uhid = '' THEN
    NEW.uhid := 'UHID-' || EXTRACT(YEAR FROM NOW())::TEXT || '-' || LPAD(nextval('uhid_seq')::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_generate_uhid
  BEFORE INSERT ON patients
  FOR EACH ROW EXECUTE FUNCTION generate_uhid();

-- ============================================================
-- 3. VITAL SIGNS
-- ============================================================
CREATE TABLE vital_signs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  bp_systolic INTEGER,
  bp_diastolic INTEGER,
  pulse INTEGER,
  temperature DECIMAL(5,2),
  respiration INTEGER,
  spo2 INTEGER,
  weight DECIMAL(5,2),
  height INTEGER,
  bmi DECIMAL(5,2),
  notes TEXT,
  recorded_by UUID REFERENCES profiles(id),
  recorded_by_name TEXT,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. CASE HISTORY
-- ============================================================
CREATE TABLE case_histories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  chief_complaint TEXT,
  history_of_present_illness TEXT,
  past_dental_history TEXT,
  past_medical_history TEXT,
  family_history TEXT,
  personal_history TEXT,
  habits JSONB DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','submitted')),
  created_by UUID REFERENCES profiles(id),
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. CLINICAL EXAMINATIONS
-- ============================================================
CREATE TABLE clinical_examinations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  facial_symmetry TEXT DEFAULT 'symmetrical',
  lymph_nodes TEXT,
  tmj TEXT,
  lips TEXT,
  soft_tissue TEXT,
  gingiva TEXT,
  hard_tissue TEXT,
  occlusion TEXT,
  periodontal TEXT,
  provisional_diagnosis TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','submitted')),
  created_by UUID REFERENCES profiles(id),
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 6. DIAGNOSES
-- ============================================================
CREATE TABLE diagnoses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  final_diagnosis TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved')),
  created_by UUID REFERENCES profiles(id),
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE diagnosis_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  diagnosis_id UUID NOT NULL REFERENCES diagnoses(id) ON DELETE CASCADE,
  tooth TEXT,
  condition TEXT NOT NULL,
  icd_code TEXT,
  notes TEXT,
  sort_order INTEGER DEFAULT 0
);

-- ============================================================
-- 7. TREATMENT PLANS
-- ============================================================
CREATE TABLE treatment_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  notes TEXT,
  total_estimated_cost DECIMAL(10,2) DEFAULT 0,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved')),
  created_by UUID REFERENCES profiles(id),
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE treatment_steps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  treatment_plan_id UUID NOT NULL REFERENCES treatment_plans(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  tooth TEXT,
  priority TEXT DEFAULT 'Medium' CHECK (priority IN ('High','Medium','Low')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','completed')),
  estimated_cost DECIMAL(10,2) DEFAULT 0
);

-- ============================================================
-- 8. PRESCRIPTIONS
-- ============================================================
CREATE TABLE prescriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE prescription_drugs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prescription_id UUID NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  drug_name TEXT NOT NULL,
  dosage TEXT,
  route TEXT DEFAULT 'Oral',
  frequency TEXT NOT NULL,
  duration TEXT,
  instructions TEXT
);

-- ============================================================
-- 9. INVESTIGATIONS
-- ============================================================
CREATE TABLE investigations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  patient_name TEXT,
  type TEXT NOT NULL,
  tooth TEXT,
  indication TEXT NOT NULL,
  urgency TEXT DEFAULT 'Routine' CHECK (urgency IN ('Routine','Urgent','Emergency')),
  status TEXT DEFAULT 'requested' CHECK (status IN ('requested','in_progress','completed')),
  requested_by UUID REFERENCES profiles(id),
  requested_by_name TEXT,
  findings TEXT,
  report_file_url TEXT,
  completed_by UUID REFERENCES profiles(id),
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ============================================================
-- 10. CONSENTS
-- ============================================================
CREATE TABLE consents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('signed','pending','not_required')),
  signed_date DATE,
  signed_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 11. APPOINTMENTS
-- ============================================================
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  patient_name TEXT,
  doctor_id UUID REFERENCES profiles(id),
  doctor_name TEXT,
  appointment_date DATE NOT NULL,
  appointment_time TIME,
  type TEXT DEFAULT 'New' CHECK (type IN ('New','Follow-up','Treatment','Emergency')),
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting','in_progress','completed','cancelled')),
  department TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 12. QUEUE
-- ============================================================
CREATE TABLE queue_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  patient_name TEXT,
  uhid TEXT,
  token TEXT NOT NULL DEFAULT '',
  type TEXT DEFAULT 'New' CHECK (type IN ('New','Follow-up')),
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting','in_consultation','completed')),
  doctor_id UUID REFERENCES profiles(id),
  doctor_name TEXT,
  urgency TEXT DEFAULT 'Routine' CHECK (urgency IN ('Routine','Urgent','Emergency')),
  queue_date DATE DEFAULT CURRENT_DATE,
  checked_in_at TIMESTAMPTZ DEFAULT NOW(),
  called_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

CREATE OR REPLACE FUNCTION generate_token()
RETURNS TRIGGER AS $$
DECLARE
  next_num INTEGER;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(token FROM 3) AS INTEGER)), 0) + 1
  INTO next_num
  FROM queue_entries
  WHERE queue_date = CURRENT_DATE;
  NEW.token := 'T-' || LPAD(next_num::TEXT, 3, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_generate_token
  BEFORE INSERT ON queue_entries
  FOR EACH ROW
  WHEN (NEW.token IS NULL OR NEW.token = '')
  EXECUTE FUNCTION generate_token();

-- ============================================================
-- 13. DENTAL CHART
-- ============================================================
CREATE TABLE dental_charts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  tooth_number INTEGER NOT NULL,
  condition TEXT NOT NULL DEFAULT 'H' CHECK (condition IN ('C','M','F','RCT','CR','BR','EX','FR','H')),
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(patient_id, tooth_number)
);

-- ============================================================
-- 14. NOTIFICATIONS
-- ============================================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT DEFAULT 'info' CHECK (type IN ('info','warning','success','danger')),
  title TEXT NOT NULL,
  message TEXT,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 15. APPROVALS
-- ============================================================
CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  patient_name TEXT,
  uhid TEXT,
  approval_type TEXT NOT NULL CHECK (approval_type IN ('Diagnosis','Treatment Plan','Prescription')),
  submitted_by UUID REFERENCES profiles(id),
  submitted_by_name TEXT,
  submitted_date DATE DEFAULT CURRENT_DATE,
  urgency TEXT DEFAULT 'Routine' CHECK (urgency IN ('Routine','Urgent')),
  summary TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_by_name TEXT,
  feedback TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 16. PATIENT QUERIES (Ask Doctor)
-- ============================================================
CREATE TABLE patient_queries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_name TEXT,
  question TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','ai_triaged','assigned','answered')),
  assigned_to UUID REFERENCES profiles(id),
  assigned_to_name TEXT,
  current_level TEXT DEFAULT 'ai_triage',
  answer TEXT,
  answered_by UUID REFERENCES profiles(id),
  answered_by_name TEXT,
  answered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 17. FILE UPLOADS
-- ============================================================
CREATE TABLE file_uploads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  file_url TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  description TEXT,
  uploaded_by_name TEXT,
  status TEXT DEFAULT 'uploaded' CHECK (status IN ('uploading','uploaded','failed')),
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 18. AI CHAT MESSAGES
-- ============================================================
CREATE TABLE ai_chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  session_id TEXT DEFAULT uuid_generate_v4()::TEXT,
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  mode TEXT DEFAULT 'public' CHECK (mode IN ('public','private')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_patients_uhid ON patients(uhid);
CREATE INDEX idx_patients_status ON patients(status);
CREATE INDEX idx_patients_assigned ON patients(assigned_to);
CREATE INDEX idx_vital_signs_patient ON vital_signs(patient_id);
CREATE INDEX idx_case_histories_patient ON case_histories(patient_id);
CREATE INDEX idx_clinical_exams_patient ON clinical_examinations(patient_id);
CREATE INDEX idx_diagnoses_patient ON diagnoses(patient_id);
CREATE INDEX idx_treatment_plans_patient ON treatment_plans(patient_id);
CREATE INDEX idx_prescriptions_patient ON prescriptions(patient_id);
CREATE INDEX idx_investigations_patient ON investigations(patient_id);
CREATE INDEX idx_investigations_status ON investigations(status);
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_date ON appointments(appointment_date);
CREATE INDEX idx_queue_date ON queue_entries(queue_date);
CREATE INDEX idx_queue_status ON queue_entries(status);
CREATE INDEX idx_dental_chart_patient ON dental_charts(patient_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, read);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_patient_queries_patient ON patient_queries(patient_id);
CREATE INDEX idx_file_uploads_patient ON file_uploads(patient_id);
CREATE INDEX idx_ai_chat_user ON ai_chat_messages(user_id);
CREATE INDEX idx_ai_chat_session ON ai_chat_messages(session_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE vital_signs ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE clinical_examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnoses ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnosis_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescription_drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE investigations ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE dental_charts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_chat_messages ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(get_user_role() != 'patient', false);
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- PROFILES
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);

-- PATIENTS: staff full access, patient sees own
CREATE POLICY "patients_staff_all" ON patients FOR ALL USING (is_staff());
CREATE POLICY "patients_patient_select" ON patients FOR SELECT USING (user_id = auth.uid());

-- VITAL SIGNS
CREATE POLICY "vitals_staff" ON vital_signs FOR ALL USING (is_staff());
CREATE POLICY "vitals_patient" ON vital_signs FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- CASE HISTORIES
CREATE POLICY "case_hist_staff" ON case_histories FOR ALL USING (is_staff());
CREATE POLICY "case_hist_patient" ON case_histories FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- CLINICAL EXAMINATIONS
CREATE POLICY "clin_exam_staff" ON clinical_examinations FOR ALL USING (is_staff());
CREATE POLICY "clin_exam_patient" ON clinical_examinations FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- DIAGNOSES
CREATE POLICY "diag_staff" ON diagnoses FOR ALL USING (is_staff());
CREATE POLICY "diag_patient" ON diagnoses FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "diag_entries_staff" ON diagnosis_entries FOR ALL USING (is_staff());
CREATE POLICY "diag_entries_patient" ON diagnosis_entries FOR SELECT
  USING (diagnosis_id IN (SELECT id FROM diagnoses WHERE patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid())));

-- TREATMENT PLANS
CREATE POLICY "tp_staff" ON treatment_plans FOR ALL USING (is_staff());
CREATE POLICY "tp_patient" ON treatment_plans FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "ts_staff" ON treatment_steps FOR ALL USING (is_staff());
CREATE POLICY "ts_patient" ON treatment_steps FOR SELECT
  USING (treatment_plan_id IN (SELECT id FROM treatment_plans WHERE patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid())));

-- PRESCRIPTIONS
CREATE POLICY "rx_staff" ON prescriptions FOR ALL USING (is_staff());
CREATE POLICY "rx_patient" ON prescriptions FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "rxd_staff" ON prescription_drugs FOR ALL USING (is_staff());
CREATE POLICY "rxd_patient" ON prescription_drugs FOR SELECT
  USING (prescription_id IN (SELECT id FROM prescriptions WHERE patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid())));

-- INVESTIGATIONS
CREATE POLICY "inv_staff" ON investigations FOR ALL USING (is_staff());
CREATE POLICY "inv_patient" ON investigations FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- CONSENTS
CREATE POLICY "con_staff" ON consents FOR ALL USING (is_staff());
CREATE POLICY "con_patient" ON consents FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- APPOINTMENTS
CREATE POLICY "appt_staff" ON appointments FOR ALL USING (is_staff());
CREATE POLICY "appt_patient_select" ON appointments FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "appt_patient_insert" ON appointments FOR INSERT
  WITH CHECK (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- QUEUE
CREATE POLICY "queue_staff" ON queue_entries FOR ALL USING (is_staff());
CREATE POLICY "queue_patient" ON queue_entries FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- DENTAL CHARTS
CREATE POLICY "dc_staff" ON dental_charts FOR ALL USING (is_staff());
CREATE POLICY "dc_patient" ON dental_charts FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- NOTIFICATIONS
CREATE POLICY "notif_select" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notif_update" ON notifications FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "notif_insert" ON notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "notif_delete" ON notifications FOR DELETE USING (user_id = auth.uid());

-- APPROVALS
CREATE POLICY "appr_staff_select" ON approvals FOR SELECT USING (is_staff());
CREATE POLICY "appr_staff_insert" ON approvals FOR INSERT WITH CHECK (is_staff());
CREATE POLICY "appr_senior_update" ON approvals FOR UPDATE
  USING (get_user_role() IN ('senior_resident','asst_professor','assoc_professor','hod'));

-- PATIENT QUERIES
CREATE POLICY "pq_patient" ON patient_queries FOR ALL USING (patient_id = auth.uid());
CREATE POLICY "pq_staff_select" ON patient_queries FOR SELECT USING (is_staff());
CREATE POLICY "pq_staff_update" ON patient_queries FOR UPDATE USING (is_staff());

-- FILE UPLOADS
CREATE POLICY "fu_patient" ON file_uploads FOR ALL USING (patient_id = auth.uid());
CREATE POLICY "fu_staff_select" ON file_uploads FOR SELECT USING (is_staff());

-- AI CHAT
CREATE POLICY "chat_own" ON ai_chat_messages FOR ALL USING (user_id = auth.uid());

-- ============================================================
-- REALTIME: enable on key tables
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE queue_entries;
ALTER PUBLICATION supabase_realtime ADD TABLE appointments;
ALTER PUBLICATION supabase_realtime ADD TABLE approvals;
ALTER PUBLICATION supabase_realtime ADD TABLE investigations;
ALTER PUBLICATION supabase_realtime ADD TABLE patients;

-- ============================================================
-- AUTO UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_patients_updated_at BEFORE UPDATE ON patients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_case_histories_updated_at BEFORE UPDATE ON case_histories FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_clinical_exams_updated_at BEFORE UPDATE ON clinical_examinations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_diagnoses_updated_at BEFORE UPDATE ON diagnoses FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_treatment_plans_updated_at BEFORE UPDATE ON treatment_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, name, email, role, department, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'patient'),
    NEW.raw_user_meta_data->>'department',
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- STORAGE BUCKETS (run separately if this errors)
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('reports', 'reports', false, 52428800, ARRAY['application/pdf','image/jpeg','image/png','image/webp','application/dicom']),
  ('uploads', 'uploads', false, 52428800, ARRAY['application/pdf','image/jpeg','image/png','image/webp']),
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "uploads_insert" ON storage.objects;
DROP POLICY IF EXISTS "uploads_select" ON storage.objects;
DROP POLICY IF EXISTS "avatars_select" ON storage.objects;
DROP POLICY IF EXISTS "avatars_insert" ON storage.objects;

CREATE POLICY "uploads_insert" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('reports','uploads','avatars') AND auth.uid() IS NOT NULL);

CREATE POLICY "uploads_select" ON storage.objects FOR SELECT
  USING (bucket_id IN ('reports','uploads','avatars') AND (
    auth.uid()::TEXT = (storage.foldername(name))[1]
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role != 'patient')
  ));

CREATE POLICY "uploads_delete" ON storage.objects FOR DELETE
  USING (auth.uid()::TEXT = (storage.foldername(name))[1]);

-- ============================================================
-- SEED: Demo users
-- NOTE: You must create these users via Supabase Auth Dashboard
-- OR use the seed script below from the SQL editor.
-- These INSERT statements seed the profiles table AFTER
-- you create the auth users. The trigger above handles this
-- automatically when users sign up.
--
-- DEMO ACCOUNTS TO CREATE IN AUTH DASHBOARD:
--   patient@dentacare.com       / Demo@1234  (role: patient)
--   reception@dentacare.com     / Demo@1234  (role: reception)
--   jrresident@dentacare.com    / Demo@1234  (role: junior_resident)
--   srresident@dentacare.com    / Demo@1234  (role: senior_resident)
--   asstprof@dentacare.com      / Demo@1234  (role: asst_professor)
--   assocprof@dentacare.com     / Demo@1234  (role: assoc_professor)
--   hod@dentacare.com           / Demo@1234  (role: hod)
--   radiology@dentacare.com     / Demo@1234  (role: radiology)
--   opincharge@dentacare.com    / Demo@1234  (role: op_incharge)
-- ============================================================

-- ============================================================
-- VERIFY: Check tables were created
-- ============================================================
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
