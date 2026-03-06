const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token')
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Network error' }))
    throw new Error(error.detail || 'Request failed')
  }

  return res.json()
}

export const api = {
  get: (endpoint) => request(endpoint),
  post: (endpoint, data) => request(endpoint, { method: 'POST', body: JSON.stringify(data) }),
  patch: (endpoint, data) => request(endpoint, { method: 'PATCH', body: JSON.stringify(data) }),
  put: (endpoint, data) => request(endpoint, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
  upload: async (endpoint, formData) => {
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    })
    if (!res.ok) throw new Error('Upload failed')
    return res.json()
  },
}

// ============================================================
// SERVICE LAYER - wraps API endpoints with fallback to mock data
// ============================================================

import {
  MOCK_PATIENTS,
  MOCK_APPOINTMENTS,
  MOCK_NOTIFICATIONS,
  MOCK_APPROVALS,
  MOCK_INVESTIGATIONS,
  MOCK_QUEUE,
  MOCK_DENTAL_CHART,
} from './mockData'

/**
 * Try a real API call; if it fails (backend not running), fall back to mock data.
 */
async function withFallback(apiCall, fallbackData) {
  try {
    return await apiCall()
  } catch (err) {
    console.warn('API call failed, using mock data:', err.message)
    return fallbackData
  }
}

// --- Auth Service ---
export const authService = {
  login: (email, password, role) =>
    api.post('/auth/login', { email, password, role }),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout', {}),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
}

// --- Patients Service ---
export const patientService = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return withFallback(
      () => api.get(`/patients/${qs ? '?' + qs : ''}`),
      { data: MOCK_PATIENTS, count: MOCK_PATIENTS.length }
    )
  },
  get: (id) =>
    withFallback(
      () => api.get(`/patients/${id}`),
      MOCK_PATIENTS.find((p) => p.id === id) || MOCK_PATIENTS[0]
    ),
  create: (data) => api.post('/patients/', data),
  update: (id, data) => api.patch(`/patients/${id}`, data),
  delete: (id) => api.delete(`/patients/${id}`),
}

// --- Clinical Service ---
export const clinicalService = {
  // Vital Signs
  getVitals: (patientId) =>
    withFallback(() => api.get(`/clinical/vitals/${patientId}`), { data: [] }),
  createVitals: (data) => api.post('/clinical/vitals', data),

  // Case History
  getCaseHistory: (patientId) =>
    withFallback(() => api.get(`/clinical/case-history/${patientId}`), null),
  createCaseHistory: (data) => api.post('/clinical/case-history', data),
  updateCaseHistory: (id, data) => api.patch(`/clinical/case-history/${id}`, data),

  // Clinical Examination
  getClinicalExam: (patientId) =>
    withFallback(() => api.get(`/clinical/clinical-exam/${patientId}`), null),
  createClinicalExam: (data) => api.post('/clinical/clinical-exam', data),
  updateClinicalExam: (id, data) =>
    api.patch(`/clinical/clinical-exam/${id}`, data),

  // Diagnosis
  getDiagnosis: (patientId) =>
    withFallback(() => api.get(`/clinical/diagnosis/${patientId}`), null),
  createDiagnosis: (data) => api.post('/clinical/diagnosis', data),
  updateDiagnosis: (id, data) => api.patch(`/clinical/diagnosis/${id}`, data),

  // Treatment Plan
  getTreatmentPlan: (patientId) =>
    withFallback(() => api.get(`/clinical/treatment-plan/${patientId}`), null),
  createTreatmentPlan: (data) => api.post('/clinical/treatment-plan', data),
  updateTreatmentPlan: (id, data) =>
    api.patch(`/clinical/treatment-plan/${id}`, data),

  // Prescriptions
  getPrescriptions: (patientId) =>
    withFallback(() => api.get(`/clinical/prescriptions/${patientId}`), {
      data: [],
    }),
  createPrescription: (data) => api.post('/clinical/prescriptions', data),

  // Consents
  getConsents: (patientId) =>
    withFallback(() => api.get(`/clinical/consents/${patientId}`), { data: [] }),
  createConsent: (data) => api.post('/clinical/consents', data),
  updateConsent: (id, data) => api.patch(`/clinical/consents/${id}`, data),
}

// --- Operations Service ---
export const opsService = {
  // Appointments
  listAppointments: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return withFallback(
      () => api.get(`/ops/appointments${qs ? '?' + qs : ''}`),
      { data: MOCK_APPOINTMENTS }
    )
  },
  createAppointment: (data) => api.post('/ops/appointments', data),
  updateAppointment: (id, data) => api.patch(`/ops/appointments/${id}`, data),
  deleteAppointment: (id) => api.delete(`/ops/appointments/${id}`),

  // Queue
  getQueue: (date) =>
    withFallback(
      () => api.get(`/ops/queue${date ? '?queue_date=' + date : ''}`),
      MOCK_QUEUE
    ),
  addToQueue: (data) => api.post('/ops/queue', data),
  updateQueueEntry: (id, data) => api.patch(`/ops/queue/${id}`, data),

  // Investigations
  listInvestigations: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return withFallback(
      () => api.get(`/ops/investigations${qs ? '?' + qs : ''}`),
      { data: MOCK_INVESTIGATIONS }
    )
  },
  createInvestigation: (data) => api.post('/ops/investigations', data),
  updateInvestigation: (id, data) =>
    api.patch(`/ops/investigations/${id}`, data),

  // Dental Chart
  getDentalChart: (patientId) =>
    withFallback(
      () => api.get(`/ops/dental-chart/${patientId}`),
      MOCK_DENTAL_CHART
    ),
  updateDentalChart: (data) => api.put('/ops/dental-chart', data),

  // Notifications
  getNotifications: (unreadOnly = false) =>
    withFallback(
      () =>
        api.get(
          `/ops/notifications${unreadOnly ? '?unread_only=true' : ''}`
        ),
      { data: MOCK_NOTIFICATIONS }
    ),
  createNotification: (data) => api.post('/ops/notifications', data),
  markNotificationRead: (id) => api.patch(`/ops/notifications/${id}/read`, {}),
  markAllNotificationsRead: () => api.patch('/ops/notifications/read-all', {}),
  deleteNotification: (id) => api.delete(`/ops/notifications/${id}`),

  // Approvals
  listApprovals: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return withFallback(
      () => api.get(`/ops/approvals${qs ? '?' + qs : ''}`),
      { data: MOCK_APPROVALS }
    )
  },
  createApproval: (data) => api.post('/ops/approvals', data),
  reviewApproval: (id, data) => api.patch(`/ops/approvals/${id}/review`, data),
}

// --- AI Service ---
export const aiService = {
  chat: (message, mode = 'public', sessionId = null) =>
    api.post('/ai/chat', { message, mode, session_id: sessionId }),
  getChatHistory: (sessionId = null) =>
    api.get(`/ai/chat/history${sessionId ? '?session_id=' + sessionId : ''}`),
  transcribe: (audioBlob) => {
    const formData = new FormData()
    formData.append('audio', audioBlob, 'audio.webm')
    return api.upload('/ai/transcribe', formData)
  },
  analyzeReport: (file, mode = 'public') => {
    const formData = new FormData()
    formData.append('report', file)
    formData.append('mode', mode)
    return api.upload('/ai/analyze-report', formData)
  },
  checkOllama: () =>
    withFallback(() => api.get('/ai/ollama/status'), {
      available: false,
      models: [],
    }),
  submitQuery: (question) => api.post('/ai/patient-query', { question }),
  listQueries: () =>
    withFallback(() => api.get('/ai/patient-queries'), { data: [] }),
  respondToQuery: (id, answer) =>
    api.patch(`/ai/patient-queries/${id}/respond`, { answer }),
}

// --- File Service ---
export const fileService = {
  upload: (file, category = 'general') => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('category', category)
    return api.upload('/files/upload', formData)
  },
  list: (category = null) =>
    withFallback(
      () => api.get(`/files/${category ? '?category=' + category : ''}`),
      { data: [] }
    ),
  delete: (id) => api.delete(`/files/${id}`),
}

// --- Analytics Service ---
export const analyticsService = {
  getDashboard: () =>
    withFallback(() => api.get('/analytics/dashboard'), {
      kpis: { total_patients: 0, active_cases: 0, today_appointments: 0, pending_approvals: 0 },
      status_distribution: {},
      department_distribution: {},
    }),
  getStaffPerformance: () =>
    withFallback(() => api.get('/analytics/staff-performance'), { data: [] }),
  getMonthlyTrends: (months = 6) =>
    withFallback(
      () => api.get(`/analytics/monthly-trends?months=${months}`),
      { data: [] }
    ),
}
