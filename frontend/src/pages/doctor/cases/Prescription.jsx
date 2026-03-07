import { useState, useEffect } from 'react'
import { Pill, Plus, Trash2, Save, Printer, Search } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useAuthStore } from '../../../store/authStore'
import { DRUG_DATABASE } from '../../../lib/constants'
import toast from 'react-hot-toast'

export default function Prescription() {
  const { user } = useAuthStore()
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [drugs, setDrugs] = useState([])
  const [showNew, setShowNew] = useState(false)
  const [newDrug, setNewDrug] = useState({ name: '', dosage: '', route: 'Oral', frequency: '', duration: '', instructions: '' })
  const [drugSearch, setDrugSearch] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    supabase.from('patients').select('id, name, uhid, allergies').order('name').then(({ data }) => {
      setPatients(data || [])
    })
  }, [])

  const filteredDrugs = DRUG_DATABASE.filter(d => d.name.toLowerCase().includes(drugSearch.toLowerCase()))

  const selectDrug = (drug) => {
    setNewDrug(prev => ({ ...prev, name: drug.name, dosage: drug.dosages[0], route: drug.routes[0] }))
    setDrugSearch('')
  }

  const handleAdd = () => {
    if (!newDrug.name || !newDrug.frequency) { toast.error('Fill drug name and frequency'); return }
    setDrugs([...drugs, { ...newDrug, id: Date.now() }])
    setNewDrug({ name: '', dosage: '', route: 'Oral', frequency: '', duration: '', instructions: '' })
    setShowNew(false)
  }

  const removeDrug = (id) => setDrugs(drugs.filter(d => d.id !== id))

  const patient = patients.find(p => p.id === selectedPatient)

  const handleSave = async () => {
    if (!selectedPatient) { toast.error('Select a patient'); return }
    if (drugs.length === 0) { toast.error('Add at least one medication'); return }
    const { error } = await supabase.from('case_sheets').insert({
      patient_id: selectedPatient,
      sheet_type: 'prescription',
      data: { drugs, notes },
      status: 'draft',
      submitted_by: user?.name || user?.email || '',
    })
    if (error) toast.error('Failed to save')
    else toast.success('Prescription saved successfully')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><Pill className="w-6 h-6" /> Prescription</h1>
          <p className="page-subtitle">Create and manage prescriptions</p>
        </div>
        <button className="btn btn-secondary"><Printer className="w-4 h-4" /> Print</button>
      </div>

      {/* Patient */}
      <div className="card p-5">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="label">Select Patient</label>
            <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} className="input max-w-md">
              <option value="">Choose patient...</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
            </select>
            {patients.length === 0 && <p className="text-xs text-text-muted mt-1">No patients registered yet</p>}
          </div>
          {patient && (patient.allergies || []).length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2">
              <p className="text-xs font-medium text-red-700">Drug Allergies:</p>
              <div className="flex gap-1 mt-1">
                {patient.allergies.map(a => <span key={a} className="badge bg-red-100 text-red-700">{a}</span>)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drug List */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="font-semibold text-text">Prescribed Medications</h3>
          <span className="text-sm text-text-secondary">{drugs.length} drug(s)</span>
        </div>
        {drugs.length === 0 ? (
          <div className="p-8 text-center text-text-muted text-sm">No medications added yet</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Drug Name</th>
                  <th>Dosage</th>
                  <th>Route</th>
                  <th>Frequency</th>
                  <th>Duration</th>
                  <th>Instructions</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {drugs.map((drug, idx) => (
                  <tr key={drug.id}>
                    <td className="text-sm">{idx + 1}</td>
                    <td className="text-sm font-medium">{drug.name}</td>
                    <td className="text-sm">{drug.dosage}</td>
                    <td className="text-sm">{drug.route}</td>
                    <td className="text-sm">{drug.frequency}</td>
                    <td className="text-sm">{drug.duration}</td>
                    <td className="text-sm text-text-secondary">{drug.instructions}</td>
                    <td>
                      <button onClick={() => removeDrug(drug.id)} className="p-1 hover:bg-red-50 rounded text-text-muted hover:text-danger">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Drug */}
      {showNew ? (
        <div className="card p-6 border-l-4 border-primary">
          <h3 className="font-semibold text-text mb-4">Add Medication</h3>
          <div className="mb-4 relative">
            <label className="label">Search Drug Database</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input value={drugSearch} onChange={e => setDrugSearch(e.target.value)} className="input pl-9" placeholder="Search drugs..." />
            </div>
            {drugSearch && filteredDrugs.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white rounded-lg shadow-xl border border-border max-h-40 overflow-y-auto">
                {filteredDrugs.map(d => (
                  <button key={d.name} onClick={() => selectDrug(d)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50">
                    {d.name} <span className="text-text-muted">({d.dosages.join(', ')})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label">Drug Name *</label>
              <input value={newDrug.name} onChange={e => setNewDrug(p => ({...p, name: e.target.value}))} className="input" />
            </div>
            <div>
              <label className="label">Dosage</label>
              <input value={newDrug.dosage} onChange={e => setNewDrug(p => ({...p, dosage: e.target.value}))} className="input" placeholder="500mg" />
            </div>
            <div>
              <label className="label">Route</label>
              <select value={newDrug.route} onChange={e => setNewDrug(p => ({...p, route: e.target.value}))} className="input">
                <option value="Oral">Oral</option><option value="Topical">Topical</option><option value="Injectable">Injectable</option>
              </select>
            </div>
            <div>
              <label className="label">Frequency *</label>
              <select value={newDrug.frequency} onChange={e => setNewDrug(p => ({...p, frequency: e.target.value}))} className="input">
                <option value="">Select</option>
                <option value="OD">OD (Once daily)</option>
                <option value="BD">BD (Twice daily)</option>
                <option value="TDS">TDS (Thrice daily)</option>
                <option value="QID">QID (Four times)</option>
                <option value="SOS">SOS (As needed)</option>
                <option value="STAT">STAT (Immediately)</option>
              </select>
            </div>
            <div>
              <label className="label">Duration</label>
              <input value={newDrug.duration} onChange={e => setNewDrug(p => ({...p, duration: e.target.value}))} className="input" placeholder="5 days" />
            </div>
            <div>
              <label className="label">Instructions</label>
              <input value={newDrug.instructions} onChange={e => setNewDrug(p => ({...p, instructions: e.target.value}))} className="input" placeholder="After food" />
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowNew(false)} className="btn btn-secondary btn-sm">Cancel</button>
            <button onClick={handleAdd} className="btn btn-primary btn-sm"><Plus className="w-3.5 h-3.5" /> Add</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowNew(true)} className="btn btn-secondary w-full">
          <Plus className="w-4 h-4" /> Add Medication
        </button>
      )}

      {/* Notes */}
      <div className="form-section">
        <h3 className="form-section-title">Prescription Notes</h3>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} className="input min-h-[60px]" placeholder="e.g. Review after 5 days..." />
      </div>

      <div className="flex gap-3 justify-end">
        <button onClick={handleSave} className="btn btn-primary"><Save className="w-4 h-4" /> Save Prescription</button>
      </div>
    </div>
  )
}
