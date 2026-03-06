import { useState } from 'react'
import { Save, Stethoscope } from 'lucide-react'
import { MOCK_PATIENTS } from '../../../lib/mockData'
import toast from 'react-hot-toast'

export default function ClinicalExam() {
  const [selectedPatient, setSelectedPatient] = useState('P001')
  const [form, setForm] = useState({
    // Extra-oral
    facialSymmetry: 'symmetrical',
    lymphNodes: 'Not palpable',
    tmj: 'Normal, no clicking or deviation',
    lips: 'Competent, no lesions',
    // Intra-oral
    softTissue: 'Healthy mucosa. No ulcers, swelling, or discoloration noted.',
    gingiva: 'Marginal gingiva slightly erythematous in lower right posterior region. Mild bleeding on probing noted w.r.t. #46.',
    hardTissue: 'Deep occlusal caries on #46 with tenderness on percussion. Restored teeth: #14 (Class II amalgam), #27 (Class I composite), #44 (Class II composite).',
    occlusion: 'Class I molar relationship bilaterally. No crossbite. Mild crowding in lower anterior region.',
    periodontal: 'Generalized mild calculus. Probing depths within normal limits except #46 (6mm on distal).',
    provisionalDiagnosis: 'Irreversible pulpitis w.r.t. #46 with periapical pathology',
  })

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const handleSave = (asDraft = true) => {
    toast.success(asDraft ? 'Clinical exam saved as draft' : 'Clinical exam submitted for review')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><Stethoscope className="w-6 h-6" /> Clinical Examination</h1>
          <p className="page-subtitle">Record extra-oral and intra-oral findings</p>
        </div>
      </div>

      {/* Patient */}
      <div className="card p-5">
        <label className="label">Select Patient</label>
        <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} className="input max-w-md">
          {MOCK_PATIENTS.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
        </select>
      </div>

      {/* Extra-Oral */}
      <div className="form-section">
        <h3 className="form-section-title">Extra-Oral Examination</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Facial Symmetry</label>
            <select value={form.facialSymmetry} onChange={e => update('facialSymmetry', e.target.value)} className="input">
              <option value="symmetrical">Symmetrical</option>
              <option value="asymmetrical">Asymmetrical</option>
            </select>
          </div>
          <div>
            <label className="label">Lymph Nodes</label>
            <input value={form.lymphNodes} onChange={e => update('lymphNodes', e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">TMJ</label>
            <input value={form.tmj} onChange={e => update('tmj', e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Lips</label>
            <input value={form.lips} onChange={e => update('lips', e.target.value)} className="input" />
          </div>
        </div>
      </div>

      {/* Intra-Oral */}
      <div className="form-section">
        <h3 className="form-section-title">Intra-Oral Examination</h3>
        <div className="space-y-4">
          <div>
            <label className="label">Soft Tissue</label>
            <textarea value={form.softTissue} onChange={e => update('softTissue', e.target.value)} className="input min-h-[80px]" />
          </div>
          <div>
            <label className="label">Gingiva</label>
            <textarea value={form.gingiva} onChange={e => update('gingiva', e.target.value)} className="input min-h-[80px]" />
          </div>
          <div>
            <label className="label">Hard Tissue / Teeth</label>
            <textarea value={form.hardTissue} onChange={e => update('hardTissue', e.target.value)} className="input min-h-[80px]" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Occlusion</label>
              <textarea value={form.occlusion} onChange={e => update('occlusion', e.target.value)} className="input min-h-[80px]" />
            </div>
            <div>
              <label className="label">Periodontal Status</label>
              <textarea value={form.periodontal} onChange={e => update('periodontal', e.target.value)} className="input min-h-[80px]" />
            </div>
          </div>
        </div>
      </div>

      {/* Provisional Diagnosis */}
      <div className="form-section">
        <h3 className="form-section-title">Provisional Diagnosis</h3>
        <textarea value={form.provisionalDiagnosis} onChange={e => update('provisionalDiagnosis', e.target.value)}
          className="input min-h-[80px]" placeholder="Based on clinical findings..." />
      </div>

      <div className="flex gap-3 justify-end">
        <button onClick={() => handleSave(true)} className="btn btn-secondary"><Save className="w-4 h-4" /> Save Draft</button>
        <button onClick={() => handleSave(false)} className="btn btn-primary">Submit for Review</button>
      </div>
    </div>
  )
}
