import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { ArrowLeft, Phone, Mail, AlertTriangle, FileText, Activity, Droplets, HeartPulse, ScanSearch, Pill } from 'lucide-react'
import StatusBadge from '../../components/shared/StatusBadge'
import DentalChart from '../../components/dental/DentalChart'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'vitals', label: 'Vitals' },
  { id: 'investigations', label: 'Investigations' },
  { id: 'prescriptions', label: 'Prescriptions' },
  { id: 'history', label: 'Visit History' },
]

export default function PatientProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [dentalChart, setDentalChart] = useState(null)
  const [vitals, setVitals] = useState([])
  const [investigations, setInvestigations] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [patRes, apptRes, chartRes, vitRes, invRes, rxRes] = await Promise.all([
          supabase.from('patients').select('*').eq('id', id).single(),
          supabase.from('staff_appointments').select('*').eq('patient_id', id).order('appointment_date', { ascending: false }),
          supabase.from('dental_charts').select('*').eq('patient_id', id).single(),
          supabase.from('vital_signs').select('*').eq('patient_id', id).order('created_at', { ascending: false }),
          supabase.from('investigations').select('*').eq('patient_id', id).order('requested_at', { ascending: false }),
          supabase.from('case_sheets').select('*').eq('patient_id', id).eq('sheet_type', 'prescription').order('created_at', { ascending: false }),
        ])
        setPatient(patRes.data || null)
        setAppointments(apptRes.data || [])
        setDentalChart(chartRes.data?.chart_data || null)
        setVitals(vitRes.data || [])
        setInvestigations(invRes.data || [])
        setPrescriptions(rxRes.data || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-text-secondary">
        Loading patient profile...
      </div>
    )
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-text-secondary gap-3">
        <p className="font-medium">Patient not found</p>
        <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm">Go back</button>
      </div>
    )
  }

  const name = patient.name || 'Patient'
  const allergies = patient.allergies || []

  return (
    <div className="space-y-6 animate-fade-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-text-secondary hover:text-text">
        <ArrowLeft className="w-4 h-4" /> Back to Patients
      </button>

      {/* Patient Header */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary shrink-0">
            {name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-text">{name}</h1>
              <StatusBadge status={patient.status} />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-text-secondary">
              <span className="flex items-center gap-1">
                <span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">{patient.uhid}</span>
              </span>
              <span>{patient.age} yrs / {patient.gender === 'M' ? 'Male' : patient.gender === 'F' ? 'Female' : patient.gender}</span>
              {patient.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {patient.phone}</span>}
              {patient.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {patient.email}</span>}
            </div>
            {patient.chief_complaint && (
              <p className="mt-2 text-sm">
                <span className="text-text-muted">Chief Complaint:</span>
                <span className="font-medium text-text ml-1">{patient.chief_complaint}</span>
              </p>
            )}
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => navigate('/doctor/case-history')} className="btn btn-primary btn-sm">
              <FileText className="w-4 h-4" /> Case Sheet
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <div className="card p-5">
              <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                <Droplets className="w-4 h-4 text-danger" /> Blood Group
              </h3>
              <span className="text-2xl font-bold text-text">{patient.blood_group || 'N/A'}</span>
            </div>
            <div className="card p-5">
              <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" /> Allergies
              </h3>
              {allergies.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {allergies.map(a => <span key={a} className="badge bg-red-100 text-red-700">{a}</span>)}
                </div>
              ) : (
                <p className="text-sm text-text-muted">No known allergies</p>
              )}
            </div>
            <div className="card p-5">
              <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" /> Assigned To
              </h3>
              <p className="text-sm text-text">{patient.assigned_to || patient.assigned_to_name || 'Not assigned'}</p>
              <p className="text-xs text-text-muted mt-1">Last Visit: {patient.last_visit || 'N/A'}</p>
            </div>
          </div>
          <div className="lg:col-span-2 card p-5">
            <h3 className="font-semibold text-text mb-4">Dental Chart</h3>
            <DentalChart chartData={dentalChart || {}} readOnly={true} />
          </div>
        </div>
      )}

      {/* Tab: Vitals */}
      {activeTab === 'vitals' && (
        <div className="card">
          <div className="card-header flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-danger" />
            <h3 className="font-semibold text-text">Vital Signs History</h3>
          </div>
          {vitals.length > 0 ? (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>BP (mmHg)</th>
                    <th>Pulse</th>
                    <th>Temp (°F)</th>
                    <th>SpO2</th>
                    <th>Weight</th>
                    <th>BMI</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {vitals.map(v => (
                    <tr key={v.id}>
                      <td className="text-sm">{(v.recorded_at || v.created_at || '').split('T')[0]}</td>
                      <td className="text-sm">
                        {v.bp_systolic && v.bp_diastolic ? `${v.bp_systolic}/${v.bp_diastolic}` : '—'}
                      </td>
                      <td className="text-sm">{v.pulse ? `${v.pulse} bpm` : '—'}</td>
                      <td className="text-sm">{v.temperature ? `${v.temperature}°` : '—'}</td>
                      <td className="text-sm">{v.spo2 ? `${v.spo2}%` : '—'}</td>
                      <td className="text-sm">{v.weight ? `${v.weight} kg` : '—'}</td>
                      <td className="text-sm">{v.bmi || '—'}</td>
                      <td className="text-sm text-text-secondary">{v.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center text-text-muted text-sm">No vital signs recorded yet</div>
          )}
        </div>
      )}

      {/* Tab: Investigations */}
      {activeTab === 'investigations' && (
        <div className="card">
          <div className="card-header flex items-center gap-2">
            <ScanSearch className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-text">Investigations</h3>
          </div>
          {investigations.length > 0 ? (
            <div className="divide-y divide-border">
              {investigations.map(inv => (
                <div key={inv.id} className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm text-text">{inv.type}</span>
                        {inv.tooth && <span className="badge badge-review">Tooth {inv.tooth}</span>}
                        {inv.urgency === 'Urgent' && <span className="badge badge-rejected">Urgent</span>}
                      </div>
                      <p className="text-xs text-text-muted mt-1">Indication: {inv.indication}</p>
                      {inv.findings && (
                        <p className="text-xs text-text-secondary mt-1">Findings: {inv.findings}</p>
                      )}
                      {inv.report_file_url && (
                        <a href={inv.report_file_url} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-primary underline mt-1 block">View Report File</a>
                      )}
                      <p className="text-xs text-text-muted mt-1">
                        Requested: {(inv.requested_at || '').split('T')[0]}
                        {inv.completed_at && ` · Completed: ${inv.completed_at.split('T')[0]}`}
                      </p>
                    </div>
                    <span className={`badge shrink-0 ${
                      inv.status === 'completed' ? 'badge-completed' :
                      inv.status === 'in_progress' ? 'badge-treatment' : 'badge-pending'
                    }`}>
                      {inv.status === 'in_progress' ? 'In Progress' : inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-text-muted text-sm">No investigations ordered yet</div>
          )}
        </div>
      )}

      {/* Tab: Prescriptions */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-4">
          {prescriptions.length === 0 ? (
            <div className="card p-12 text-center text-text-muted text-sm">No prescriptions yet</div>
          ) : (
            prescriptions.map(sheet => {
              const drugs = sheet.data?.drugs || []
              const notes = sheet.data?.notes || ''
              return (
                <div key={sheet.id} className="card">
                  <div className="card-header flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-text">
                        Prescription — {(sheet.created_at || '').split('T')[0]}
                      </h3>
                    </div>
                    <span className="text-xs text-text-muted">By: {sheet.submitted_by || 'Doctor'}</span>
                  </div>
                  <div className="card-body">
                    {drugs.length > 0 ? (
                      <div className="table-wrapper">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Drug</th>
                              <th>Dosage</th>
                              <th>Route</th>
                              <th>Frequency</th>
                              <th>Duration</th>
                              <th>Instructions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {drugs.map((drug, idx) => (
                              <tr key={drug.id || idx}>
                                <td className="text-sm">{idx + 1}</td>
                                <td className="text-sm font-medium">{drug.name}</td>
                                <td className="text-sm">{drug.dosage || '—'}</td>
                                <td className="text-sm">{drug.route || '—'}</td>
                                <td><span className="badge badge-review">{drug.frequency}</span></td>
                                <td className="text-sm">{drug.duration || '—'}</td>
                                <td className="text-sm text-text-secondary">{drug.instructions || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-sm text-text-muted">No medications listed.</p>
                    )}
                    {notes && (
                      <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                        <p className="text-xs font-medium text-amber-700">Notes</p>
                        <p className="text-sm text-amber-900 mt-0.5">{notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Tab: Visit History */}
      {activeTab === 'history' && (
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-text">Visit History</h3>
          </div>
          <div className="card-body">
            {appointments.length > 0 ? (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Doctor</th>
                      <th>Type</th>
                      <th>Department</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map(a => (
                      <tr key={a.id}>
                        <td className="text-sm">{a.appointment_date}</td>
                        <td className="text-sm">{a.appointment_time}</td>
                        <td className="text-sm">{a.doctor_name}</td>
                        <td><span className="badge badge-review">{a.appointment_type}</span></td>
                        <td className="text-sm">{a.department}</td>
                        <td>
                          <span className={`badge ${
                            a.status === 'completed' ? 'badge-completed' :
                            a.status === 'in_progress' ? 'badge-treatment' : 'badge-pending'
                          }`}>
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-text-muted py-4 text-center">No visit history</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
