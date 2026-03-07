import { useState, useEffect } from 'react'
import { HeartPulse, Save, Thermometer, Activity, Wind } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function VitalSigns() {
  const { user } = useAuthStore()
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [vitals, setVitals] = useState({
    bp_systolic: '', bp_diastolic: '', pulse: '', temperature: '',
    respiration: '', spo2: '', weight: '', height: '', bmi: '',
    notes: '',
  })

  useEffect(() => {
    supabase.from('patients').select('id, name, uhid').order('name').then(({ data }) => {
      setPatients(data || [])
    })
  }, [])

  const update = (field, val) => {
    setVitals(prev => {
      const updated = { ...prev, [field]: val }
      if (updated.weight && updated.height) {
        const h = parseFloat(updated.height) / 100
        updated.bmi = (parseFloat(updated.weight) / (h * h)).toFixed(1)
      }
      return updated
    })
  }

  const handleSave = async () => {
    if (!selectedPatient) { toast.error('Select a patient'); return }
    const record = {
      patient_id: selectedPatient,
      bp_systolic: vitals.bp_systolic ? parseInt(vitals.bp_systolic) : null,
      bp_diastolic: vitals.bp_diastolic ? parseInt(vitals.bp_diastolic) : null,
      pulse: vitals.pulse ? parseInt(vitals.pulse) : null,
      temperature: vitals.temperature ? parseFloat(vitals.temperature) : null,
      respiration: vitals.respiration ? parseInt(vitals.respiration) : null,
      spo2: vitals.spo2 ? parseInt(vitals.spo2) : null,
      weight: vitals.weight ? parseFloat(vitals.weight) : null,
      height: vitals.height ? parseFloat(vitals.height) : null,
      bmi: vitals.bmi ? parseFloat(vitals.bmi) : null,
      notes: vitals.notes,
      recorded_by: user?.name || user?.email || '',
    }
    const { error } = await supabase.from('vital_signs').insert(record)
    if (error) {
      toast.error('Failed to save vital signs')
    } else {
      toast.success('Vital signs recorded successfully')
      setVitals({ bp_systolic: '', bp_diastolic: '', pulse: '', temperature: '', respiration: '', spo2: '', weight: '', height: '', bmi: '', notes: '' })
      setSelectedPatient('')
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><HeartPulse className="w-6 h-6 text-danger" /> Vital Signs</h1>
          <p className="page-subtitle">Record patient vital signs</p>
        </div>
      </div>

      {/* Patient Selector */}
      <div className="card p-5">
        <label className="label">Select Patient</label>
        <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} className="input max-w-md">
          <option value="">Choose patient...</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
        </select>
        {patients.length === 0 && (
          <p className="text-xs text-text-muted mt-1">No patients registered yet</p>
        )}
      </div>

      {/* Vitals Form */}
      <div className="form-section">
        <h3 className="form-section-title">Vital Measurements</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="label flex items-center gap-1"><Activity className="w-3.5 h-3.5" /> Blood Pressure (mmHg)</label>
            <div className="flex gap-2">
              <input type="number" value={vitals.bp_systolic} onChange={e => update('bp_systolic', e.target.value)} className="input" placeholder="Systolic" />
              <span className="self-center text-text-muted">/</span>
              <input type="number" value={vitals.bp_diastolic} onChange={e => update('bp_diastolic', e.target.value)} className="input" placeholder="Diastolic" />
            </div>
          </div>
          <div>
            <label className="label flex items-center gap-1"><HeartPulse className="w-3.5 h-3.5" /> Pulse Rate (bpm)</label>
            <input type="number" value={vitals.pulse} onChange={e => update('pulse', e.target.value)} className="input" placeholder="72" />
          </div>
          <div>
            <label className="label flex items-center gap-1"><Thermometer className="w-3.5 h-3.5" /> Temperature (°F)</label>
            <input type="number" step="0.1" value={vitals.temperature} onChange={e => update('temperature', e.target.value)} className="input" placeholder="98.6" />
          </div>
          <div>
            <label className="label flex items-center gap-1"><Wind className="w-3.5 h-3.5" /> Respiration (/min)</label>
            <input type="number" value={vitals.respiration} onChange={e => update('respiration', e.target.value)} className="input" placeholder="16" />
          </div>
          <div>
            <label className="label">SpO2 (%)</label>
            <input type="number" value={vitals.spo2} onChange={e => update('spo2', e.target.value)} className="input" placeholder="98" />
          </div>
          <div>
            <label className="label">Weight (kg)</label>
            <input type="number" step="0.1" value={vitals.weight} onChange={e => update('weight', e.target.value)} className="input" placeholder="70" />
          </div>
          <div>
            <label className="label">Height (cm)</label>
            <input type="number" value={vitals.height} onChange={e => update('height', e.target.value)} className="input" placeholder="170" />
          </div>
          <div>
            <label className="label">BMI (auto-calculated)</label>
            <input type="text" value={vitals.bmi} readOnly className="input bg-gray-50" placeholder="Auto" />
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea value={vitals.notes} onChange={e => update('notes', e.target.value)} className="input min-h-[60px]" placeholder="Additional observations..." />
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} className="btn btn-primary">
          <Save className="w-4 h-4" /> Save Vital Signs
        </button>
      </div>
    </div>
  )
}
