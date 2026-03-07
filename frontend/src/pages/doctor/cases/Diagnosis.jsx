import { useState, useEffect } from 'react'
import { Save, ClipboardCheck, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useAuthStore } from '../../../store/authStore'
import toast from 'react-hot-toast'

const icdSuggestions = [
  { code: 'K04.0', label: 'Pulpitis' },
  { code: 'K04.1', label: 'Necrosis of pulp' },
  { code: 'K04.4', label: 'Acute apical periodontitis' },
  { code: 'K02.1', label: 'Dentine caries' },
  { code: 'K05.1', label: 'Chronic gingivitis' },
  { code: 'K08.1', label: 'Loss of teeth due to extraction' },
]

export default function Diagnosis() {
  const { user } = useAuthStore()
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [diagnoses, setDiagnoses] = useState([])
  const [newDiag, setNewDiag] = useState({ tooth: '', condition: '', icd: '', notes: '' })
  const [showNew, setShowNew] = useState(false)
  const [finalDiagnosis, setFinalDiagnosis] = useState('')

  useEffect(() => {
    supabase.from('patients').select('id, name, uhid').order('name').then(({ data }) => {
      setPatients(data || [])
    })
  }, [])

  const handleAdd = () => {
    if (!newDiag.condition) { toast.error('Enter diagnosis condition'); return }
    setDiagnoses([...diagnoses, { ...newDiag, id: Date.now() }])
    setNewDiag({ tooth: '', condition: '', icd: '', notes: '' })
    setShowNew(false)
  }

  const removeDiag = (id) => setDiagnoses(diagnoses.filter(d => d.id !== id))

  const handleSave = async (submit = false) => {
    if (!selectedPatient) { toast.error('Select a patient'); return }
    const { error } = await supabase.from('case_sheets').insert({
      patient_id: selectedPatient,
      sheet_type: 'diagnosis',
      data: { diagnoses, finalDiagnosis },
      status: submit ? 'submitted' : 'draft',
      submitted_by: user?.name || user?.email || '',
    })
    if (error) toast.error('Failed to save')
    else toast.success(submit ? 'Diagnosis submitted for approval' : 'Diagnosis saved as draft')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><ClipboardCheck className="w-6 h-6" /> Diagnosis</h1>
          <p className="page-subtitle">Document clinical diagnosis with ICD codes</p>
        </div>
      </div>

      <div className="card p-5">
        <label className="label">Select Patient</label>
        <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} className="input max-w-md">
          <option value="">Choose patient...</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
        </select>
        {patients.length === 0 && <p className="text-xs text-text-muted mt-1">No patients registered yet</p>}
      </div>

      {/* Diagnosis Entries */}
      {diagnoses.length > 0 && (
        <div className="space-y-3">
          {diagnoses.map(diag => (
            <div key={diag.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {diag.tooth && <span className="badge bg-blue-100 text-blue-700">Tooth #{diag.tooth}</span>}
                    <span className="font-semibold text-text">{diag.condition}</span>
                    {diag.icd && <span className="badge badge-draft font-mono">{diag.icd}</span>}
                  </div>
                  {diag.notes && <p className="text-sm text-text-secondary">{diag.notes}</p>}
                </div>
                <button onClick={() => removeDiag(diag.id)} className="p-1.5 hover:bg-red-50 rounded text-text-muted hover:text-danger">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add New */}
      {showNew ? (
        <div className="card p-6 border-l-4 border-primary">
          <h3 className="font-semibold text-text mb-4">Add Diagnosis</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Tooth #</label>
              <input value={newDiag.tooth} onChange={e => setNewDiag(p => ({...p, tooth: e.target.value}))} className="input" placeholder="e.g., 36" />
            </div>
            <div>
              <label className="label">ICD Code</label>
              <select value={newDiag.icd} onChange={e => setNewDiag(p => ({...p, icd: e.target.value}))} className="input">
                <option value="">Select ICD code</option>
                {icdSuggestions.map(s => <option key={s.code} value={s.code}>{s.code} - {s.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Condition / Diagnosis *</label>
              <input value={newDiag.condition} onChange={e => setNewDiag(p => ({...p, condition: e.target.value}))} className="input" placeholder="e.g., Irreversible Pulpitis" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Notes</label>
              <textarea value={newDiag.notes} onChange={e => setNewDiag(p => ({...p, notes: e.target.value}))} className="input min-h-[60px]" placeholder="Clinical findings supporting diagnosis..." />
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowNew(false)} className="btn btn-secondary btn-sm">Cancel</button>
            <button onClick={handleAdd} className="btn btn-primary btn-sm"><Plus className="w-3.5 h-3.5" /> Add</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowNew(true)} className="btn btn-secondary w-full">
          <Plus className="w-4 h-4" /> Add Diagnosis
        </button>
      )}

      {/* Final Diagnosis */}
      <div className="form-section">
        <h3 className="form-section-title">Final Diagnosis Summary</h3>
        <textarea value={finalDiagnosis} onChange={e => setFinalDiagnosis(e.target.value)}
          className="input min-h-[80px]" placeholder="Consolidated final diagnosis..." />
      </div>

      <div className="flex gap-3 justify-end">
        <button onClick={() => handleSave(false)} className="btn btn-secondary"><Save className="w-4 h-4" /> Save Draft</button>
        <button onClick={() => handleSave(true)} className="btn btn-primary">Submit for Approval</button>
      </div>
    </div>
  )
}
