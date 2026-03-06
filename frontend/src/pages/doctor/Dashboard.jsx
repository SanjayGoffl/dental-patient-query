import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { patientService, opsService, analyticsService } from '../../lib/api'
import { MOCK_QUEUE } from '../../lib/mockData'
import { ROLE_LABELS } from '../../lib/constants'
import { Users, Calendar, ClipboardCheck, Clock, TrendingUp, AlertCircle, ArrowRight, Activity, Kanban, FileText } from 'lucide-react'
import KPICard from '../../components/shared/KPICard'

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const role = user?.role || 'junior_resident'

  const [appointments, setAppointments] = useState([])
  const [recentPatients, setRecentPatients] = useState([])
  const [approvals, setApprovals] = useState([])
  const [queue, setQueue] = useState(MOCK_QUEUE)
  const [analyticsKpis, setAnalyticsKpis] = useState(null)

  useEffect(() => {
    const load = async () => {
      const [apptRes, patRes, approvalRes, queueRes, analyticsRes] = await Promise.all([
        opsService.listAppointments({ limit: 4 }),
        patientService.list({ limit: 5 }),
        opsService.listApprovals(),
        opsService.getQueue(),
        analyticsService.getDashboard(),
      ])
      setAppointments((apptRes.data || []).slice(0, 4))
      setRecentPatients((patRes.data || []).slice(0, 5))
      setApprovals((approvalRes.data || []).slice(0, 4))
      if (queueRes) setQueue(queueRes)
      if (analyticsRes) setAnalyticsKpis(analyticsRes.kpis)
    }
    load()
  }, [])

  // Role-specific KPI configurations
  const buildKpis = () => {
    const q = queue || MOCK_QUEUE
    const kpis_by_role = {
      junior_resident: [
        { label: 'My Patients', value: String(recentPatients.length || 6), change: 'Assigned to me', icon: Users, color: 'text-primary', bg: 'bg-primary/10', trend: 'up' },
        { label: 'Cases in Draft', value: '2', change: 'Needs completion', icon: FileText, color: 'text-warning', bg: 'bg-warning/10' },
        { label: 'Today\'s Appointments', value: String(appointments.length || 4), change: 'Today', icon: Calendar, color: 'text-success', bg: 'bg-success/10', trend: 'up' },
        { label: 'Pending Reviews', value: String(approvals.length || 3), change: 'From Sr. Resident', icon: ClipboardCheck, color: 'text-accent', bg: 'bg-accent/10' },
      ],
      senior_resident: [
        { label: 'Pending Approvals', value: String(approvals.length || 4), change: 'Requires action', icon: ClipboardCheck, color: 'text-warning', bg: 'bg-warning/10', trend: 'up' },
        { label: 'Cases Under Review', value: '6', change: '+2 today', icon: FileText, color: 'text-primary', bg: 'bg-primary/10' },
        { label: 'Junior Residents', value: '3', change: 'Active', icon: Users, color: 'text-success', bg: 'bg-success/10' },
        { label: 'Completed Today', value: '5', change: '+3 vs yesterday', icon: Activity, color: 'text-accent', bg: 'bg-accent/10', trend: 'up' },
      ],
      asst_professor: [
        { label: 'Approvals Queue', value: String(approvals.length || 4), change: '1 urgent', icon: ClipboardCheck, color: 'text-danger', bg: 'bg-danger/10', trend: 'up' },
        { label: 'Total Patients', value: String(analyticsKpis?.total_patients || 24), change: 'This month', icon: FileText, color: 'text-primary', bg: 'bg-primary/10' },
        { label: 'Active Cases', value: String(analyticsKpis?.active_cases || 8), change: 'Active', icon: Activity, color: 'text-success', bg: 'bg-success/10' },
        { label: 'Appointments', value: String(analyticsKpis?.today_appointments || 12), change: 'Today', icon: Calendar, color: 'text-accent', bg: 'bg-accent/10' },
      ],
      hod: [
        { label: 'Dept. Cases', value: String(analyticsKpis?.total_patients || 48), change: 'This month', icon: Users, color: 'text-primary', bg: 'bg-primary/10', trend: 'up' },
        { label: 'Critical Approvals', value: String(analyticsKpis?.pending_approvals || 2), change: 'Needs attention', icon: AlertCircle, color: 'text-danger', bg: 'bg-danger/10' },
        { label: 'Staff Active', value: '12', change: 'On duty', icon: Users, color: 'text-success', bg: 'bg-success/10' },
        { label: 'Monthly Completion', value: '89%', change: '+4% vs last month', icon: TrendingUp, color: 'text-accent', bg: 'bg-accent/10', trend: 'up' },
      ],
      op_incharge: [
        { label: 'In Queue', value: String((q.waiting || []).length), change: 'Waiting', icon: Kanban, color: 'text-warning', bg: 'bg-warning/10' },
        { label: 'In Consultation', value: String((q.inConsultation || []).length), change: 'Active', icon: Activity, color: 'text-success', bg: 'bg-success/10' },
        { label: 'Completed Today', value: String((q.completed || []).length), change: 'Finished', icon: ClipboardCheck, color: 'text-primary', bg: 'bg-primary/10' },
        { label: 'Avg Wait Time', value: '18m', change: '-3m vs avg', icon: Clock, color: 'text-accent', bg: 'bg-accent/10', trend: 'up' },
      ],
      reception: [
        { label: 'Registrations Today', value: '5', change: '+2 walk-in', icon: Users, color: 'text-primary', bg: 'bg-primary/10', trend: 'up' },
        { label: 'Appointments Today', value: String(analyticsKpis?.today_appointments || 12), change: '3 remaining', icon: Calendar, color: 'text-success', bg: 'bg-success/10' },
        { label: 'Queue Length', value: String((q.waiting || []).length), change: 'Waiting', icon: Kanban, color: 'text-warning', bg: 'bg-warning/10' },
        { label: 'Completed', value: String((q.completed || []).length), change: 'Today', icon: ClipboardCheck, color: 'text-accent', bg: 'bg-accent/10' },
      ],
      radiology: [
        { label: 'Pending Requests', value: '3', change: '1 urgent', icon: FileText, color: 'text-danger', bg: 'bg-danger/10', trend: 'up' },
        { label: 'In Progress', value: '1', change: 'OPG scan', icon: Activity, color: 'text-warning', bg: 'bg-warning/10' },
        { label: 'Completed Today', value: '5', change: '+2 vs avg', icon: ClipboardCheck, color: 'text-success', bg: 'bg-success/10', trend: 'up' },
        { label: 'Reports Delivered', value: '4', change: 'To doctors', icon: FileText, color: 'text-primary', bg: 'bg-primary/10' },
      ],
    }
    return kpis_by_role[role] || kpis_by_role.junior_resident
  }

  const kpis = buildKpis()

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="page-title">
          {role === 'hod' ? 'Department Dashboard' : role === 'op_incharge' ? 'OP Dashboard' : 'Dashboard'}
        </h1>
        <p className="page-subtitle">Welcome back, {user?.name || 'Doctor'}. Here's your overview for today.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => (
          <KPICard key={i} {...kpi} />
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="font-semibold text-text">Today's Schedule</h2>
            <button onClick={() => navigate('/doctor/appointments')} className="text-primary text-sm hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="card-body space-y-2">
            {appointments.length > 0 ? appointments.map(apt => (
              <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-alt transition-colors">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex flex-col items-center justify-center">
                  <Clock className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-text truncate">{apt.patientName || apt.patient_name}</div>
                  <div className="text-xs text-text-secondary">{apt.time} - {apt.type}</div>
                </div>
                <span className={`badge ${apt.status === 'in_progress' ? 'badge-treatment' : 'badge-pending'}`}>
                  {apt.status === 'in_progress' ? 'Active' : 'Waiting'}
                </span>
              </div>
            )) : (
              <p className="text-sm text-text-muted py-4 text-center">No appointments today</p>
            )}
          </div>
        </div>

        {/* Recent Patients */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="font-semibold text-text">Recent Patients</h2>
            <button onClick={() => navigate('/doctor/patients')} className="text-primary text-sm hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="card-body space-y-2">
            {recentPatients.map(patient => (
              <div key={patient.id} onClick={() => navigate(`/doctor/patients/${patient.id}`)}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-alt transition-colors cursor-pointer">
                <div className="w-10 h-10 bg-sky-100 rounded-full flex items-center justify-center text-xs font-bold text-sky-700">
                  {(patient.name || 'P').split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-text truncate">{patient.name}</div>
                  <div className="text-xs text-text-secondary">{patient.uhid} - {patient.chiefComplaint || patient.chief_complaint}</div>
                </div>
                <span className={`badge badge-${patient.status}`}>
                  {patient.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Approvals - for senior roles */}
      {['senior_resident', 'asst_professor', 'assoc_professor', 'hod'].includes(role) && approvals.length > 0 && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="font-semibold text-text flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-warning" /> Pending Approvals
            </h2>
            <button onClick={() => navigate('/doctor/approvals')} className="text-primary text-sm hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="card-body">
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Type</th>
                    <th>Submitted By</th>
                    <th>Urgency</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {approvals.map(a => (
                    <tr key={a.id}>
                      <td>
                        <div className="font-medium text-sm">{a.patient || a.patient_name}</div>
                        <div className="text-xs text-text-muted">{a.uhid}</div>
                      </td>
                      <td><span className="badge badge-review">{a.type || a.approval_type}</span></td>
                      <td className="text-sm">{a.submittedBy || a.submitted_by_name}</td>
                      <td>
                        <span className={`badge ${(a.urgency || a.priority) === 'urgent' ? 'badge-rejected' : 'badge-draft'}`}>
                          {a.urgency || a.priority || 'Normal'}
                        </span>
                      </td>
                      <td>
                        <button onClick={() => navigate('/doctor/approvals')} className="btn btn-primary btn-sm">Review</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
