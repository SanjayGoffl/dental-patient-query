import { useState } from 'react'
import { Plus, Trash2, Save, Microscope, Send } from 'lucide-react'
import { MOCK_PATIENTS, MOCK_INVESTIGATIONS } from '../../../lib/mockData'
import { INVESTIGATION_TYPES } from '../../../lib/constants'
import toast from 'react-hot-toast'

export default function Investigations() {
  const [selectedPatient, setSelectedPatient] = useState('P001')
  const [investigations, setInvestigations] = useState(MOCK_INVESTIGATIONS)
  const [showNew, setShowNew] = useState(false)
  const [newInv, setNewInv] = useState({ type: '', tooth: '', indication: '', urgency: 'Routine' })

  const handleAdd = () => {
    if (!newInv.type || !newInv.indication) { toast.error('Fill type and indication'); return }
    const inv = {
      id: `INV${String(investigations.length + 1).padStart(3, '0')}`,
      patientId: selectedPatient,
      patientName: MOCK_PATIENTS.find(p => p.id === selectedPatient)?.name || '',
      ...newInv,
      status: 'requested',
      requestedBy: 'Dr. Diva Chaitava',
    }
    setInvestigations([inv, ...investigations])
    setNewInv({ type: '', tooth: '', indication: '', urgency: 'Routine' })
    setShowNew(false)
    toast.success('Investigation request sent to Radiology')
  }

  const statusBadge = (status) => {
    const map = { requested: 'badge-pending', in_progress: 'badge-treatment', completed: 'badge-completed' }
    return <span className={`badge ${map[status] || 'badge-draft'}`}>{status}</span>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><Microscope className="w-6 h-6" /> Investigations</h1>
          <p className="page-subtitle">Request and track diagnostic investigations</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn btn-primary">
          <Plus className="w-4 h-4" /> New Request
        </button>
      </div>

      {/* New Investigation Form */}
      {showNew && (
        <div className="card p-6 border-l-4 border-primary">
          <h3 className="font-semibold text-text mb-4">New Investigation Request</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Type *</label>
              <select value={newInv.type} onChange={e => setNewInv(p => ({...p, type: e.target.value}))} className="input">
                <option value="">Select</option>
                {INVESTIGATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Tooth #</label>
              <input value={newInv.tooth} onChange={e => setNewInv(p => ({...p, tooth: e.target.value}))} className="input" placeholder="e.g., 46" />
            </div>
            <div>
              <label className="label">Urgency</label>
              <select value={newInv.urgency} onChange={e => setNewInv(p => ({...p, urgency: e.target.value}))} className="input">
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
            <div>
              <label className="label">Indication *</label>
              <input value={newInv.indication} onChange={e => setNewInv(p => ({...p, indication: e.target.value}))} className="input" placeholder="Reason for investigation" />
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowNew(false)} className="btn btn-secondary btn-sm">Cancel</button>
            <button onClick={handleAdd} className="btn btn-primary btn-sm"><Send className="w-3.5 h-3.5" /> Send Request</button>
          </div>
        </div>
      )}

      {/* Patient */}
      <div className="card p-5">
        <label className="label">Filter by Patient</label>
        <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} className="input max-w-md">
          <option value="">All Patients</option>
          {MOCK_PATIENTS.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
        </select>
      </div>

      {/* Investigations Table */}
      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Type</th>
                <th>Tooth</th>
                <th>Indication</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Requested By</th>
              </tr>
            </thead>
            <tbody>
              {investigations
                .filter(inv => !selectedPatient || inv.patientId === selectedPatient)
                .map(inv => (
                  <tr key={inv.id}>
                    <td className="text-sm font-mono">{inv.id}</td>
                    <td className="text-sm font-medium">{inv.patientName}</td>
                    <td><span className="badge badge-review">{inv.type}</span></td>
                    <td className="text-sm">{inv.tooth || '-'}</td>
                    <td className="text-sm max-w-[200px] truncate">{inv.indication}</td>
                    <td>
                      <span className={`badge ${inv.urgency === 'Urgent' ? 'badge-rejected' : 'badge-draft'}`}>{inv.urgency}</span>
                    </td>
                    <td>{statusBadge(inv.status)}</td>
                    <td className="text-sm">{inv.requestedBy}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
