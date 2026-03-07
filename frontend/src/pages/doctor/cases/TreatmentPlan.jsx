import { useState, useEffect } from 'react'
import { Save, Plus, Trash2, ListChecks } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useAuthStore } from '../../../store/authStore'
import toast from 'react-hot-toast'

export default function TreatmentPlan() {
  const { user } = useAuthStore()
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [steps, setSteps] = useState([])
  const [showNew, setShowNew] = useState(false)
  const [newStep, setNewStep] = useState({ step: '', tooth: '', priority: 'Medium', estimatedCost: '' })
  const [notes, setNotes] = useState('')

  useEffect(() => {
    supabase.from('patients').select('id, name, uhid').order('name').then(({ data }) => {
      setPatients(data || [])
    })
  }, [])

  const handleAdd = () => {
    if (!newStep.step) { toast.error('Enter treatment step'); return }
    setSteps([...steps, { ...newStep, id: Date.now(), status: 'pending' }])
    setNewStep({ step: '', tooth: '', priority: 'Medium', estimatedCost: '' })
    setShowNew(false)
  }

  const removeStep = (id) => setSteps(steps.filter(s => s.id !== id))
  const totalCost = steps.reduce((sum, s) => sum + (parseInt(s.estimatedCost) || 0), 0)

  const handleSave = async (submit = false) => {
    if (!selectedPatient) { toast.error('Select a patient'); return }
    const { error } = await supabase.from('case_sheets').insert({
      patient_id: selectedPatient,
      sheet_type: 'treatment_plan',
      data: { steps, notes, totalCost },
      status: submit ? 'submitted' : 'draft',
      submitted_by: user?.name || user?.email || '',
    })
    if (error) toast.error('Failed to save')
    else toast.success(submit ? 'Treatment plan submitted for approval' : 'Treatment plan saved as draft')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><ListChecks className="w-6 h-6" /> Treatment Plan</h1>
          <p className="page-subtitle">Create and manage treatment plans</p>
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

      {/* Treatment Steps */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="font-semibold text-text">Treatment Steps</h3>
          {totalCost > 0 && (
            <div className="text-sm text-text-secondary">
              Estimated Total: <span className="font-bold text-text">Rs. {totalCost.toLocaleString()}</span>
            </div>
          )}
        </div>
        {steps.length === 0 ? (
          <div className="p-8 text-center text-text-muted text-sm">No treatment steps added yet</div>
        ) : (
          <div className="divide-y divide-border">
            {steps.map((step, idx) => (
              <div key={step.id} className="flex items-center gap-4 px-6 py-4">
                <span className="text-sm font-bold text-text-muted w-6">{idx + 1}.</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm text-text">{step.step}</span>
                    {step.tooth && step.tooth !== '-' && <span className="badge bg-blue-100 text-blue-700">#{step.tooth}</span>}
                  </div>
                  <div className="flex gap-3 mt-1 text-xs text-text-muted">
                    <span>Priority: {step.priority}</span>
                    {step.estimatedCost && <span>Est: Rs. {parseInt(step.estimatedCost).toLocaleString()}</span>}
                  </div>
                </div>
                <span className={`badge ${step.status === 'completed' ? 'badge-completed' : 'badge-pending'}`}>
                  {step.status}
                </span>
                <button onClick={() => removeStep(step.id)} className="p-1.5 hover:bg-red-50 rounded text-text-muted hover:text-danger">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Step */}
      {showNew ? (
        <div className="card p-6 border-l-4 border-primary">
          <h3 className="font-semibold text-text mb-4">Add Treatment Step</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Treatment *</label>
              <input value={newStep.step} onChange={e => setNewStep(p => ({...p, step: e.target.value}))} className="input" placeholder="e.g., Root Canal Treatment" />
            </div>
            <div>
              <label className="label">Tooth #</label>
              <input value={newStep.tooth} onChange={e => setNewStep(p => ({...p, tooth: e.target.value}))} className="input" placeholder="e.g., 36" />
            </div>
            <div>
              <label className="label">Priority</label>
              <select value={newStep.priority} onChange={e => setNewStep(p => ({...p, priority: e.target.value}))} className="input">
                <option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="label">Estimated Cost (Rs.)</label>
              <input type="number" value={newStep.estimatedCost} onChange={e => setNewStep(p => ({...p, estimatedCost: e.target.value}))} className="input" placeholder="5000" />
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowNew(false)} className="btn btn-secondary btn-sm">Cancel</button>
            <button onClick={handleAdd} className="btn btn-primary btn-sm"><Plus className="w-3.5 h-3.5" /> Add</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowNew(true)} className="btn btn-secondary w-full">
          <Plus className="w-4 h-4" /> Add Treatment Step
        </button>
      )}

      {/* Notes */}
      <div className="form-section">
        <h3 className="form-section-title">Plan Notes</h3>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} className="input min-h-[80px]" placeholder="e.g. Treatment to be completed in 3-4 visits..." />
      </div>

      <div className="flex gap-3 justify-end">
        <button onClick={() => handleSave(false)} className="btn btn-secondary"><Save className="w-4 h-4" /> Save Draft</button>
        <button onClick={() => handleSave(true)} className="btn btn-primary">Submit for Approval</button>
      </div>
    </div>
  )
}
