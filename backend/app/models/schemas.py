from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import date, datetime


# ============================================================
# AUTH
# ============================================================
class LoginRequest(BaseModel):
    email: str
    password: str
    role: Optional[str] = None


class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str = "patient"
    phone: Optional[str] = None


class AuthResponse(BaseModel):
    access_token: str
    user: dict


# ============================================================
# PROFILE
# ============================================================
class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    avatar_url: Optional[str] = None


# ============================================================
# PATIENT
# ============================================================
class PatientCreate(BaseModel):
    first_name: str
    last_name: Optional[str] = None
    dob: Optional[date] = None
    age: Optional[int] = None
    gender: str
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    blood_group: Optional[str] = None
    occupation: Optional[str] = None
    marital_status: Optional[str] = None
    department: Optional[str] = None
    chief_complaint: Optional[str] = None
    referred_by: Optional[str] = None
    allergies: List[str] = []
    medical_history: Optional[dict] = None
    emergency_contact: Optional[dict] = None


class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    dob: Optional[date] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    blood_group: Optional[str] = None
    occupation: Optional[str] = None
    marital_status: Optional[str] = None
    department: Optional[str] = None
    chief_complaint: Optional[str] = None
    referred_by: Optional[str] = None
    allergies: Optional[List[str]] = None
    medical_history: Optional[dict] = None
    emergency_contact: Optional[dict] = None
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None


# ============================================================
# VITAL SIGNS
# ============================================================
class VitalSignsCreate(BaseModel):
    patient_id: str
    bp_systolic: Optional[int] = None
    bp_diastolic: Optional[int] = None
    pulse: Optional[int] = None
    temperature: Optional[float] = None
    respiration: Optional[int] = None
    spo2: Optional[int] = None
    weight: Optional[float] = None
    height: Optional[int] = None
    bmi: Optional[float] = None
    notes: Optional[str] = None


# ============================================================
# CASE HISTORY
# ============================================================
class CaseHistoryCreate(BaseModel):
    patient_id: str
    chief_complaint: Optional[str] = None
    history_of_present_illness: Optional[str] = None
    past_dental_history: Optional[str] = None
    past_medical_history: Optional[str] = None
    family_history: Optional[str] = None
    personal_history: Optional[str] = None
    habits: List[str] = []
    status: str = "draft"


class CaseHistoryUpdate(BaseModel):
    chief_complaint: Optional[str] = None
    history_of_present_illness: Optional[str] = None
    past_dental_history: Optional[str] = None
    past_medical_history: Optional[str] = None
    family_history: Optional[str] = None
    personal_history: Optional[str] = None
    habits: Optional[List[str]] = None
    status: Optional[str] = None


# ============================================================
# CLINICAL EXAMINATION
# ============================================================
class ClinicalExamCreate(BaseModel):
    patient_id: str
    facial_symmetry: str = "symmetrical"
    lymph_nodes: Optional[str] = None
    tmj: Optional[str] = None
    lips: Optional[str] = None
    soft_tissue: Optional[str] = None
    gingiva: Optional[str] = None
    hard_tissue: Optional[str] = None
    occlusion: Optional[str] = None
    periodontal: Optional[str] = None
    provisional_diagnosis: Optional[str] = None
    status: str = "draft"


class ClinicalExamUpdate(BaseModel):
    facial_symmetry: Optional[str] = None
    lymph_nodes: Optional[str] = None
    tmj: Optional[str] = None
    lips: Optional[str] = None
    soft_tissue: Optional[str] = None
    gingiva: Optional[str] = None
    hard_tissue: Optional[str] = None
    occlusion: Optional[str] = None
    periodontal: Optional[str] = None
    provisional_diagnosis: Optional[str] = None
    status: Optional[str] = None


# ============================================================
# DIAGNOSIS
# ============================================================
class DiagnosisEntryCreate(BaseModel):
    tooth: Optional[str] = None
    condition: str
    icd_code: Optional[str] = None
    notes: Optional[str] = None
    sort_order: int = 0


class DiagnosisCreate(BaseModel):
    patient_id: str
    final_diagnosis: Optional[str] = None
    entries: List[DiagnosisEntryCreate] = []
    status: str = "draft"


class DiagnosisUpdate(BaseModel):
    final_diagnosis: Optional[str] = None
    entries: Optional[List[DiagnosisEntryCreate]] = None
    status: Optional[str] = None


# ============================================================
# TREATMENT PLAN
# ============================================================
class TreatmentStepCreate(BaseModel):
    step_order: int = 0
    description: str
    tooth: Optional[str] = None
    priority: str = "Medium"
    status: str = "pending"
    estimated_cost: float = 0


class TreatmentPlanCreate(BaseModel):
    patient_id: str
    notes: Optional[str] = None
    steps: List[TreatmentStepCreate] = []
    status: str = "draft"


class TreatmentPlanUpdate(BaseModel):
    notes: Optional[str] = None
    steps: Optional[List[TreatmentStepCreate]] = None
    status: Optional[str] = None


# ============================================================
# PRESCRIPTION
# ============================================================
class PrescriptionDrugCreate(BaseModel):
    drug_name: str
    dosage: Optional[str] = None
    route: str = "Oral"
    frequency: str
    duration: Optional[str] = None
    instructions: Optional[str] = None


class PrescriptionCreate(BaseModel):
    patient_id: str
    notes: Optional[str] = None
    drugs: List[PrescriptionDrugCreate] = []


# ============================================================
# INVESTIGATION
# ============================================================
class InvestigationCreate(BaseModel):
    patient_id: str
    patient_name: Optional[str] = None
    type: str
    tooth: Optional[str] = None
    indication: str
    urgency: str = "Routine"


class InvestigationUpdate(BaseModel):
    status: Optional[str] = None
    findings: Optional[str] = None
    report_file_url: Optional[str] = None


# ============================================================
# CONSENT
# ============================================================
class ConsentCreate(BaseModel):
    patient_id: str
    consent_type: str
    status: str = "pending"
    signed_date: Optional[date] = None
    signed_by: Optional[str] = None


class ConsentUpdate(BaseModel):
    status: Optional[str] = None
    signed_date: Optional[date] = None
    signed_by: Optional[str] = None


# ============================================================
# APPOINTMENT
# ============================================================
class AppointmentCreate(BaseModel):
    patient_id: str
    patient_name: Optional[str] = None
    doctor_id: Optional[str] = None
    doctor_name: Optional[str] = None
    appointment_date: date
    appointment_time: str  # HH:MM format
    type: str = "New"
    department: Optional[str] = None
    notes: Optional[str] = None


class AppointmentUpdate(BaseModel):
    doctor_id: Optional[str] = None
    doctor_name: Optional[str] = None
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = None
    type: Optional[str] = None
    status: Optional[str] = None
    department: Optional[str] = None
    notes: Optional[str] = None


# ============================================================
# QUEUE
# ============================================================
class QueueEntryCreate(BaseModel):
    patient_id: str
    patient_name: Optional[str] = None
    uhid: Optional[str] = None
    type: str = "New"
    urgency: str = "Routine"


class QueueEntryUpdate(BaseModel):
    status: Optional[str] = None
    doctor_id: Optional[str] = None
    doctor_name: Optional[str] = None


# ============================================================
# DENTAL CHART
# ============================================================
class DentalChartUpdate(BaseModel):
    patient_id: str
    tooth_number: int
    condition: str


class DentalChartBulkUpdate(BaseModel):
    patient_id: str
    entries: List[DentalChartUpdate]


# ============================================================
# NOTIFICATION
# ============================================================
class NotificationCreate(BaseModel):
    user_id: str
    type: str = "info"
    title: str
    message: Optional[str] = None


# ============================================================
# APPROVAL
# ============================================================
class ApprovalCreate(BaseModel):
    patient_id: str
    patient_name: Optional[str] = None
    uhid: Optional[str] = None
    approval_type: str
    summary: Optional[str] = None
    urgency: str = "Routine"


class ApprovalReview(BaseModel):
    status: str  # 'approved' or 'rejected'
    feedback: Optional[str] = None


# ============================================================
# PATIENT QUERY
# ============================================================
class PatientQueryCreate(BaseModel):
    question: str


class PatientQueryResponse(BaseModel):
    answer: str


# ============================================================
# AI CHAT
# ============================================================
class AIChatRequest(BaseModel):
    message: str
    mode: str = "public"  # 'public' or 'private'
    session_id: Optional[str] = None


# ============================================================
# VOICE / WHISPER
# ============================================================
class TranscriptionResponse(BaseModel):
    text: str
    language: Optional[str] = None
