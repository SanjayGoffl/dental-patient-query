import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { patientService, opsService } from '../../lib/api'
import { MOCK_PATIENTS, MOCK_DENTAL_CHART } from '../../lib/mockData'
import { ArrowLeft, Phone, Mail, AlertTriangle, FileText, Activity, Droplets } from 'lucide-react'
import StatusBadge from '../../components/shared/StatusBadge'
import DentalChart from '../../components/dental/DentalChart'

export default function PatientProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [dentalChart, setDentalChart] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [patRes, apptRes, chartRes] = await Promise.all([
          patientService.get(id),
          opsService.listAppointments({ patient_id: id }),
          opsService.getDentalChart(id),
        ])
        setPatient(patRes || MOCK_PATIENTS.find(p => p.id === id) || MOCK_PATIENTS[0])
        setAppointments(apptRes.data || [])
        setDentalChart(chartRes)
      } catch (_) {
        setPatient(MOCK_PATIENTS.find(p => p.id === id) || MOCK_PATIENTS[0])
        setDentalChart(MOCK_DENTAL_CHART)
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

  if (!patient) return null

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
              <span className="flex items-center gap-1"><span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">{patient.uhid}</span></span>
              <span>{patient.age} yrs / {patient.gender === 'M' ? 'Male' : patient.gender === 'F' ? 'Female' : patient.gender}</span>
              <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {patient.phone}</span>
              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {patient.email}</span>
            </div>
            <p className="mt-2 text-sm">
              <span className="text-text-muted">Chief Complaint:</span>
              <span className="font-medium text-text ml-1">{patient.chiefComplaint || patient.chief_complaint}</span>
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => navigate('/doctor/case-history')} className="btn btn-primary btn-sm">
              <FileText className="w-4 h-4" /> Case Sheet
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Medical Info */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-semibold text-text mb-3 flex items-center gap-2"><Droplets className="w-4 h-4 text-danger" /> Blood Group</h3>
            <span className="text-2xl font-bold text-text">{patient.bloodGroup || patient.blood_group || 'N/A'}</span>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-text mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-warning" /> Allergies</h3>
            {allergies.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {allergies.map(a => <span key={a} className="badge bg-red-100 text-red-700">{a}</span>)}
              </div>
            ) : (
              <p className="text-sm text-text-muted">No known allergies</p>
            )}
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-text mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-primary" /> Assigned To</h3>
            <p className="text-sm text-text">{patient.assignedTo || patient.assigned_to || 'Not assigned'}</p>
            <p className="text-xs text-text-muted mt-1">Last Visit: {patient.lastVisit || patient.last_visit || 'N/A'}</p>
          </div>
        </div>

        {/* Dental Chart */}
        <div className="lg:col-span-2 card p-5">
          <h3 className="font-semibold text-text mb-4">Dental Chart</h3>
          <DentalChart chartData={dentalChart || MOCK_DENTAL_CHART} readOnly={true} />
        </div>
      </div>

      {/* Visit History */}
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
                      <td className="text-sm">{a.date || a.appointment_date}</td>
                      <td className="text-sm">{a.time || a.appointment_time}</td>
                      <td className="text-sm">{a.doctor || a.doctor_name}</td>
                      <td><span className="badge badge-review">{a.type || a.appointment_type}</span></td>
                      <td className="text-sm">{a.department}</td>
                      <td>
                        <span className={`badge ${a.status === 'completed' ? 'badge-completed' : a.status === 'in_progress' ? 'badge-treatment' : 'badge-pending'}`}>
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
    </div>
  )
}
