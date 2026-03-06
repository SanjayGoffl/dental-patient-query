-- ============================================================
-- Dental OPD Case Sheet Management System
-- Supabase Database Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. PROFILES (extends Supabase auth.users)
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN (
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
CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  uhid TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT,
  dob DATE,
  age INTEGER,
  gender TEXT NOT NULL CHECK (gender IN ('M', 'F', 'O')),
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
    'draft', 'review', 'pending', 'approved', 'consented',
    'treatment', 'completed', 'closed', 'rejected'
  )),
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  assigned_to_name TEXT,
  last_visit DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-generate UHID
CREATE SEQUENCE uhid_seq START 1;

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
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. CLINICAL EXAMINATIONS
-- ============================================================
CREATE TABLE clinical_examinations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  -- Extra-oral
  facial_symmetry TEXT DEFAULT 'symmetrical',
  lymph_nodes TEXT,
  tmj TEXT,
  lips TEXT,
  -- Intra-oral
  soft_tissue TEXT,
  gingiva TEXT,
  hard_tissue TEXT,
  occlusion TEXT,
  periodontal TEXT,
  provisional_diagnosis TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted')),
  created_by UUID REFERENCES profiles(id),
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
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved')),
  created_by UUID REFERENCES profiles(id),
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
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved')),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE treatment_steps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  treatment_plan_id UUID NOT NULL REFERENCES treatment_plans(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  tooth TEXT,
  priority TEXT DEFAULT 'Medium' CHECK (priority IN ('High', 'Medium', 'Low')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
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
  type TEXT NOT NULL CHECK (type IN (
    'RVG/IOPA', 'OPG', 'CBCT', 'Lateral Cephalogram',
    'Blood Test', 'Biopsy', 'Culture'
  )),
  tooth TEXT,
  indication TEXT NOT NULL,
  urgency TEXT DEFAULT 'Routine' CHECK (urgency IN ('Routine', 'Urgent', 'Emergency')),
  status TEXT DEFAULT 'requested' CHECK (status IN ('requested', 'in_progress', 'completed')),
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
  status TEXT DEFAULT 'pending' CHECK (status IN ('signed', 'pending', 'not_required')),
  signed_date DATE,
  signed_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 11. APPOINTMENTS
-- ============================================================
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  patient_name TEXT,
  doctor_id UUID REFERENCES profiles(id),
  doctor_name TEXT,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  type TEXT DEFAULT 'New' CHECK (type IN ('New', 'Follow-up', 'Treatment')),
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'in_progress', 'completed', 'cancelled')),
  department TEXT,
  notes TEXT,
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
  token TEXT NOT NULL,
  type TEXT DEFAULT 'New' CHECK (type IN ('New', 'Follow-up')),
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'in_consultation', 'completed')),
  doctor_id UUID REFERENCES profiles(id),
  doctor_name TEXT,
  urgency TEXT DEFAULT 'Routine' CHECK (urgency IN ('Routine', 'Urgent', 'Emergency')),
  queue_date DATE DEFAULT CURRENT_DATE,
  checked_in_at TIMESTAMPTZ DEFAULT NOW(),
  called_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- Auto-generate daily token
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
  tooth_number INTEGER NOT NULL CHECK (tooth_number BETWEEN 11 AND 48),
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
  type TEXT DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'danger')),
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
  approval_type TEXT NOT NULL CHECK (approval_type IN ('Diagnosis', 'Treatment Plan', 'Prescription')),
  submitted_by UUID REFERENCES profiles(id),
  submitted_by_name TEXT,
  submitted_date DATE DEFAULT CURRENT_DATE,
  urgency TEXT DEFAULT 'Routine' CHECK (urgency IN ('Routine', 'Urgent')),
  summary TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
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
  question TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'ai_triaged', 'assigned', 'answered')),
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
  status TEXT DEFAULT 'uploaded' CHECK (status IN ('uploading', 'uploaded', 'failed')),
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 18. AI CHAT MESSAGES
-- ============================================================
CREATE TABLE ai_chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  session_id UUID DEFAULT uuid_generate_v4(),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  mode TEXT DEFAULT 'public' CHECK (mode IN ('public', 'private')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES for performance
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
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX idx_queue_date ON queue_entries(queue_date);
CREATE INDEX idx_queue_status ON queue_entries(status);
CREATE INDEX idx_dental_chart_patient ON dental_charts(patient_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, read);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_submitted ON approvals(submitted_by);
CREATE INDEX idx_patient_queries_patient ON patient_queries(patient_id);
CREATE INDEX idx_patient_queries_assigned ON patient_queries(assigned_to);
CREATE INDEX idx_file_uploads_patient ON file_uploads(patient_id);
CREATE INDEX idx_ai_chat_user ON ai_chat_messages(user_id);
CREATE INDEX idx_ai_chat_session ON ai_chat_messages(session_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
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

-- Helper function: get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function: check if user is staff
CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN AS $$
  SELECT get_user_role() != 'patient';
$$ LANGUAGE sql SECURITY DEFINER;

-- PROFILES: users can read all profiles, update own
CREATE POLICY "Profiles are viewable by everyone" ON profiles
  FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- PATIENTS: staff can CRUD, patients see own record
CREATE POLICY "Staff can view all patients" ON patients
  FOR SELECT USING (is_staff());
CREATE POLICY "Patients can view own record" ON patients
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Staff can insert patients" ON patients
  FOR INSERT WITH CHECK (is_staff());
CREATE POLICY "Staff can update patients" ON patients
  FOR UPDATE USING (is_staff());
CREATE POLICY "Staff can delete patients" ON patients
  FOR DELETE USING (is_staff());

-- VITAL SIGNS: staff can CRUD, patients see own
CREATE POLICY "Staff can manage vital signs" ON vital_signs
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own vitals" ON vital_signs
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- CASE HISTORIES: staff can CRUD, patients see own
CREATE POLICY "Staff can manage case histories" ON case_histories
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own case history" ON case_histories
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- CLINICAL EXAMINATIONS: staff can CRUD, patients see own
CREATE POLICY "Staff can manage clinical exams" ON clinical_examinations
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own clinical exam" ON clinical_examinations
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- DIAGNOSES + ENTRIES: staff can CRUD, patients see own
CREATE POLICY "Staff can manage diagnoses" ON diagnoses
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own diagnoses" ON diagnoses
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "Staff can manage diagnosis entries" ON diagnosis_entries
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own diagnosis entries" ON diagnosis_entries
  FOR SELECT USING (diagnosis_id IN (
    SELECT id FROM diagnoses WHERE patient_id IN (
      SELECT id FROM patients WHERE user_id = auth.uid()
    )
  ));

-- TREATMENT PLANS + STEPS: staff can CRUD, patients see own
CREATE POLICY "Staff can manage treatment plans" ON treatment_plans
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own treatment plans" ON treatment_plans
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "Staff can manage treatment steps" ON treatment_steps
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own treatment steps" ON treatment_steps
  FOR SELECT USING (treatment_plan_id IN (
    SELECT id FROM treatment_plans WHERE patient_id IN (
      SELECT id FROM patients WHERE user_id = auth.uid()
    )
  ));

-- PRESCRIPTIONS + DRUGS: staff can CRUD, patients see own
CREATE POLICY "Staff can manage prescriptions" ON prescriptions
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own prescriptions" ON prescriptions
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "Staff can manage prescription drugs" ON prescription_drugs
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own prescription drugs" ON prescription_drugs
  FOR SELECT USING (prescription_id IN (
    SELECT id FROM prescriptions WHERE patient_id IN (
      SELECT id FROM patients WHERE user_id = auth.uid()
    )
  ));

-- INVESTIGATIONS: staff can CRUD, patients see own
CREATE POLICY "Staff can manage investigations" ON investigations
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own investigations" ON investigations
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- CONSENTS: staff can CRUD, patients see own
CREATE POLICY "Staff can manage consents" ON consents
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own consents" ON consents
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- APPOINTMENTS: staff can CRUD, patients can see and create own
CREATE POLICY "Staff can manage appointments" ON appointments
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own appointments" ON appointments
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));
CREATE POLICY "Patients can create appointments" ON appointments
  FOR INSERT WITH CHECK (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- QUEUE: staff can CRUD
CREATE POLICY "Staff can manage queue" ON queue_entries
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own queue status" ON queue_entries
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- DENTAL CHARTS: staff can CRUD, patients see own
CREATE POLICY "Staff can manage dental charts" ON dental_charts
  FOR ALL USING (is_staff());
CREATE POLICY "Patients can view own dental chart" ON dental_charts
  FOR SELECT USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

-- NOTIFICATIONS: users see own
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "System can create notifications" ON notifications
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can delete own notifications" ON notifications
  FOR DELETE USING (user_id = auth.uid());

-- APPROVALS: staff can CRUD based on role
CREATE POLICY "Staff can view approvals" ON approvals
  FOR SELECT USING (is_staff());
CREATE POLICY "Staff can create approvals" ON approvals
  FOR INSERT WITH CHECK (is_staff());
CREATE POLICY "Senior staff can update approvals" ON approvals
  FOR UPDATE USING (
    get_user_role() IN ('senior_resident', 'asst_professor', 'assoc_professor', 'hod')
  );

-- PATIENT QUERIES: patients manage own, staff can view/respond
CREATE POLICY "Patients can manage own queries" ON patient_queries
  FOR ALL USING (patient_id = auth.uid());
CREATE POLICY "Staff can view assigned queries" ON patient_queries
  FOR SELECT USING (is_staff());
CREATE POLICY "Staff can respond to queries" ON patient_queries
  FOR UPDATE USING (is_staff());

-- FILE UPLOADS: patients manage own, staff can view
CREATE POLICY "Patients can manage own uploads" ON file_uploads
  FOR ALL USING (patient_id = auth.uid());
CREATE POLICY "Staff can view uploads" ON file_uploads
  FOR SELECT USING (is_staff());

-- AI CHAT: users manage own messages
CREATE POLICY "Users can manage own chat messages" ON ai_chat_messages
  FOR ALL USING (user_id = auth.uid());

-- ============================================================
-- REALTIME: enable on key tables
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE queue_entries;
ALTER PUBLICATION supabase_realtime ADD TABLE appointments;
ALTER PUBLICATION supabase_realtime ADD TABLE approvals;

-- ============================================================
-- STORAGE: create buckets
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('reports', 'reports', false),
  ('uploads', 'uploads', false),
  ('avatars', 'avatars', true);

-- Storage policies
CREATE POLICY "Users can upload own files" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('reports', 'uploads') AND auth.uid()::TEXT = (storage.foldername(name))[1]
  );
CREATE POLICY "Users can view own files" ON storage.objects
  FOR SELECT USING (
    bucket_id IN ('reports', 'uploads') AND (
      auth.uid()::TEXT = (storage.foldername(name))[1] OR
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role != 'patient')
    )
  );
CREATE POLICY "Anyone can view avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users can upload own avatar" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND auth.uid()::TEXT = (storage.foldername(name))[1]
  );

-- ============================================================
-- UPDATED_AT TRIGGER (auto-update timestamp)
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
-- SEED: insert profile on auth signup via trigger
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'patient')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
