import { useState } from 'react'
import { Save, Plus, Trash2, Mic } from 'lucide-react'
import { MOCK_PATIENTS } from '../../../lib/mockData'
import toast from 'react-hot-toast'

export default function CaseHistory() {
  const [selectedPatient, setSelectedPatient] = useState('P001')
  const [form, setForm] = useState({
    chiefComplaint: 'Pain in lower right molar region since 1 week',
    historyOfPresentIllness: 'Patient reports intermittent throbbing pain in the lower right posterior region for the past 7 days. Pain increases with hot and cold stimuli. Mild swelling noted. Patient has been taking OTC painkillers (Paracetamol 500mg) with temporary relief.',
    pastDentalHistory: 'Root canal treatment done on #25 two years ago. Extraction of #28 one year ago. Regular dental checkups every 6 months.',
    pastMedicalHistory: 'Hypertension - on Amlodipine 5mg daily. No history of diabetes, cardiac disease, or bleeding disorders.',
    familyHistory: 'Father - Diabetic. Mother - Hypertensive. No hereditary dental conditions reported.',
    personalHistory: '',
    habits: [],
  })

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const habitOptions = ['Smoking', 'Tobacco chewing', 'Betel nut', 'Alcohol', 'Bruxism', 'Mouth breathing', 'Thumb sucking']

  const toggleHabit = (h) => {
    setForm(prev => ({
      ...prev,
      habits: prev.habits.includes(h) ? prev.habits.filter(x => x !== h) : [...prev.habits, h]
    }))
  }

  const handleSave = (asDraft = true) => {
    toast.success(asDraft ? 'Case history saved as draft' : 'Case history submitted for review')
  }

  const patient = MOCK_PATIENTS.find(p => p.id === selectedPatient)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Case History</h1>
          <p className="page-subtitle">Document patient case history and presenting complaint</p>
        </div>
      </div>

      {/* Patient Selector */}
      <div className="card p-5">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="label">Select Patient</label>
            <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} className="input max-w-md">
              {MOCK_PATIENTS.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
            </select>
          </div>
          {patient && (
            <div className="text-right">
              <div className="text-sm font-medium text-text">{patient.name}</div>
              <div className="text-xs text-text-muted">{patient.age}/{patient.gender} | {patient.bloodGroup}</div>
              {patient.allergies.length > 0 && (
                <div className="flex gap-1 justify-end mt-1">
                  {patient.allergies.map(a => <span key={a} className="badge bg-red-100 text-red-700 text-[10px]">{a}</span>)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Chief Complaint */}
      <div className="form-section">
        <h3 className="form-section-title">Chief Complaint</h3>
        <div className="relative">
          <textarea value={form.chiefComplaint} onChange={e => update('chiefComplaint', e.target.value)}
            className="input min-h-[80px]" placeholder="Patient's main complaint in their own words..." />
        </div>
      </div>

      {/* History of Present Illness */}
      <div className="form-section">
        <h3 className="form-section-title">History of Present Illness</h3>
        <textarea value={form.historyOfPresentIllness} onChange={e => update('historyOfPresentIllness', e.target.value)}
          className="input min-h-[120px]" placeholder="Detailed history: onset, duration, character, severity, aggravating/relieving factors..." />
      </div>

      {/* Past History */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="form-section">
          <h3 className="form-section-title">Past Dental History</h3>
          <textarea value={form.pastDentalHistory} onChange={e => update('pastDentalHistory', e.target.value)}
            className="input min-h-[100px]" placeholder="Previous dental treatments, extractions, prosthetics..." />
        </div>
        <div className="form-section">
          <h3 className="form-section-title">Past Medical History</h3>
          <textarea value={form.pastMedicalHistory} onChange={e => update('pastMedicalHistory', e.target.value)}
            className="input min-h-[100px]" placeholder="Medical conditions, surgeries, medications, hospitalizations..." />
        </div>
      </div>

      {/* Family History */}
      <div className="form-section">
        <h3 className="form-section-title">Family History</h3>
        <textarea value={form.familyHistory} onChange={e => update('familyHistory', e.target.value)}
          className="input min-h-[80px]" placeholder="Relevant family medical/dental history..." />
      </div>

      {/* Habits */}
      <div className="form-section">
        <h3 className="form-section-title">Habits</h3>
        <div className="flex flex-wrap gap-2">
          {habitOptions.map(h => (
            <button key={h} type="button" onClick={() => toggleHabit(h)}
              className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                form.habits.includes(h) ? 'border-warning bg-warning/10 text-warning' : 'border-border hover:bg-gray-50'
              }`}>
              {h}
            </button>
          ))}
        </div>
      </div>

      {/* Personal History */}
      <div className="form-section">
        <h3 className="form-section-title">Personal History</h3>
        <textarea value={form.personalHistory} onChange={e => update('personalHistory', e.target.value)}
          className="input min-h-[80px]" placeholder="Diet, occupation, lifestyle factors..." />
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end">
        <button onClick={() => handleSave(true)} className="btn btn-secondary">
          <Save className="w-4 h-4" /> Save Draft
        </button>
        <button onClick={() => handleSave(false)} className="btn btn-primary">
          Submit for Review
        </button>
      </div>
    </div>
  )
}
