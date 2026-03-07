import { useState, useEffect } from 'react'
import { FileSignature, Check, AlertTriangle } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import toast from 'react-hot-toast'

const CONSENT_TYPES = [
  'General Treatment Consent',
  'Anesthesia Consent',
  'Surgical Consent',
  'Radiology Consent',
  'Informed Consent for RCT',
  'Extraction Consent',
  'Prosthetic Consent',
]

const statusStyles = {
  signed: { badge: 'badge-completed', label: 'Signed' },
  pending: { badge: 'badge-pending', label: 'Pending' },
  not_required: { badge: 'badge-draft', label: 'Not Required' },
}

export default function Consent() {
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [consents, setConsents] = useState(
    CONSENT_TYPES.map((type, i) => ({ id: i + 1, type, status: 'pending', date: null, signedBy: null }))
  )

  useEffect(() => {
    supabase.from('patients').select('id, name, uhid').order('name').then(({ data }) => {
      setPatients(data || [])
    })
  }, [])

  const handleSign = (id) => {
    const patientName = patients.find(p => p.id === selectedPatient)?.name || ''
    setConsents(prev => prev.map(c =>
      c.id === id ? { ...c, status: 'signed', date: new Date().toISOString().split('T')[0], signedBy: patientName || 'Patient' } : c
    ))
    toast.success('Consent signed successfully')
  }

  const handleNotRequired = (id) => {
    setConsents(prev => prev.map(c =>
      c.id === id ? { ...c, status: 'not_required' } : c
    ))
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><FileSignature className="w-6 h-6" /> Consent Management</h1>
          <p className="page-subtitle">Manage patient consent forms</p>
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

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-yellow-800">Important</p>
          <p className="text-xs text-yellow-700 mt-0.5">All required consents must be signed before proceeding with treatment. Ensure the patient understands the procedure, risks, and alternatives.</p>
        </div>
      </div>

      <div className="space-y-3">
        {consents.map(consent => {
          const style = statusStyles[consent.status]
          return (
            <div key={consent.id} className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    consent.status === 'signed' ? 'bg-success/10' : consent.status === 'pending' ? 'bg-warning/10' : 'bg-gray-100'
                  }`}>
                    <FileSignature className={`w-5 h-5 ${
                      consent.status === 'signed' ? 'text-success' : consent.status === 'pending' ? 'text-warning' : 'text-text-muted'
                    }`} />
                  </div>
                  <div>
                    <h3 className="font-medium text-text text-sm">{consent.type}</h3>
                    {consent.date && <p className="text-xs text-text-muted">Signed on {consent.date} by {consent.signedBy}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge ${style.badge}`}>{style.label}</span>
                  {consent.status === 'pending' && (
                    <>
                      <button onClick={() => handleSign(consent.id)} className="btn btn-primary btn-sm">
                        <Check className="w-3.5 h-3.5" /> Mark Signed
                      </button>
                      <button onClick={() => handleNotRequired(consent.id)} className="btn btn-secondary btn-sm text-xs">
                        Not Required
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
