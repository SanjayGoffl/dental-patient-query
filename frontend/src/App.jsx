import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'

// Layouts
import DoctorLayout from './layouts/DoctorLayout'
import PatientLayout from './layouts/PatientLayout'

// Auth Pages
import LoginPage from './pages/auth/LoginPage'
import PatientRegisterPage from './pages/auth/PatientRegisterPage'
import PatientOnboarding from './pages/auth/PatientOnboarding'

// Patient Pages
import PatientDashboard from './pages/patient/Dashboard'
import PatientAppointments from './pages/patient/Appointments'
import PatientReports from './pages/patient/Reports'
import PatientDentalChart from './pages/patient/DentalChartPage'
import PatientUpload from './pages/patient/Upload'
import PatientPrescriptions from './pages/patient/Prescriptions'
import AIAssistant from './pages/patient/AIAssistant'
import AskDoctor from './pages/patient/AskDoctor'
import PatientProfile from './pages/patient/Profile'
import PatientSettings from './pages/patient/Settings'
import PatientNotifications from './pages/patient/Notifications'

// Doctor Pages
import DoctorDashboard from './pages/doctor/Dashboard'
import DoctorPatients from './pages/doctor/Patients'
import DoctorPatientProfile from './pages/doctor/PatientProfile'
import DoctorRegister from './pages/doctor/Register'
import VitalSigns from './pages/doctor/VitalSigns'
import CaseHistory from './pages/doctor/cases/CaseHistory'
import ClinicalExam from './pages/doctor/cases/ClinicalExam'
import DoctorDentalChart from './pages/doctor/cases/DentalChartPage'
import Investigations from './pages/doctor/cases/Investigations'
import Diagnosis from './pages/doctor/cases/Diagnosis'
import TreatmentPlan from './pages/doctor/cases/TreatmentPlan'
import Consent from './pages/doctor/cases/Consent'
import Prescription from './pages/doctor/cases/Prescription'
import DoctorQueue from './pages/doctor/Queue'
import DoctorAppointments from './pages/doctor/Appointments'
import DoctorApprovals from './pages/doctor/Approvals'
import DoctorNotifications from './pages/doctor/Notifications'
import RadiologyQueue from './pages/doctor/RadiologyQueue'
import DoctorSettings from './pages/doctor/Settings'
import Analytics from './pages/doctor/Analytics'
import PatientQueries from './pages/doctor/PatientQueries'

// Admin Pages
import AdminLayout from './pages/admin/AdminLayout'
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminStaffManagement from './pages/admin/AdminStaffManagement'

const LEGACY_ROLE_MAP = {
  junior_resident: 'senior_resident',
  asst_professor: 'senior_resident',
  assoc_professor: 'senior_resident',
}

const resolveRole = (role) => LEGACY_ROLE_MAP[role] || role

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuthStore()
  const resolvedRole = resolveRole(user?.role)

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(resolvedRole)) {
    if (resolvedRole === 'patient') return <Navigate to="/patient" replace />
    if (resolvedRole === 'admin') return <Navigate to="/admin" replace />
    return <Navigate to="/login" replace />
  }
  return children
}

export default function App() {
  const { isAuthenticated, user } = useAuthStore()
  const resolvedRole = resolveRole(user?.role)

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={
        isAuthenticated
          ? <Navigate to={resolvedRole === 'patient' ? '/patient' : resolvedRole === 'admin' ? '/admin' : '/doctor'} replace />
          : <LoginPage />
      } />
      <Route path="/register" element={<PatientRegisterPage />} />
      <Route path="/onboarding" element={<PatientOnboarding />} />

      {/* Patient Portal */}
      <Route path="/patient" element={<ProtectedRoute allowedRoles={['patient']}><PatientLayout /></ProtectedRoute>}>
        <Route index element={<PatientDashboard />} />
        <Route path="appointments" element={<PatientAppointments />} />
        <Route path="reports" element={<PatientReports />} />
        <Route path="dental-chart" element={<PatientDentalChart />} />
        <Route path="upload" element={<PatientUpload />} />
        <Route path="prescriptions" element={<PatientPrescriptions />} />
        <Route path="ai-assistant" element={<AIAssistant />} />
        <Route path="ask-doctor" element={<AskDoctor />} />
        <Route path="profile" element={<PatientProfile />} />
        <Route path="settings" element={<PatientSettings />} />
        <Route path="notifications" element={<PatientNotifications />} />
      </Route>

      {/* Doctor/Staff Portal */}
      <Route path="/doctor" element={
        <ProtectedRoute allowedRoles={['senior_resident','hod','op_incharge','reception','radiology']}>
          <DoctorLayout />
        </ProtectedRoute>
      }>
        <Route index element={<DoctorDashboard />} />
        <Route path="patients" element={<DoctorPatients />} />
        <Route path="patients/:id" element={<DoctorPatientProfile />} />
        <Route path="register" element={<DoctorRegister />} />
        <Route path="vital-signs" element={<VitalSigns />} />
        <Route path="case-history" element={<CaseHistory />} />
        <Route path="clinical-exam" element={<ClinicalExam />} />
        <Route path="dental-chart" element={<DoctorDentalChart />} />
        <Route path="investigations" element={<Investigations />} />
        <Route path="diagnosis" element={<Diagnosis />} />
        <Route path="treatment-plan" element={<TreatmentPlan />} />
        <Route path="consent" element={<Consent />} />
        <Route path="prescription" element={<Prescription />} />
        <Route path="queue" element={<DoctorQueue />} />
        <Route path="appointments" element={<DoctorAppointments />} />
        <Route path="approvals" element={<DoctorApprovals />} />
        <Route path="notifications" element={<DoctorNotifications />} />
        <Route path="radiology-queue" element={<RadiologyQueue />} />
        <Route path="patient-queries" element={<PatientQueries />} />
        <Route path="settings" element={<DoctorSettings />} />
        <Route path="analytics" element={<Analytics />} />
      </Route>

      {/* Admin Portal */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<AdminDashboard />} />
        <Route path="staff" element={<AdminStaffManagement />} />
      </Route>

      {/* Redirect root */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
