import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserPlus, Save } from 'lucide-react'
import { DEPARTMENTS } from '../../lib/constants'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'

export default function Register() {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    firstName: '', lastName: '', dob: '', age: '', gender: '',
    phone: '', email: '', address: '', bloodGroup: '',
    occupation: '', maritalStatus: '', department: DEPARTMENTS[0] || '',
    chiefComplaint: '', referredBy: '',
  })

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const generateUHID = () => {
    const year = new Date().getFullYear()
    const rand = Math.floor(1000 + Math.random() * 9000)
    return `UHID-${year}-${rand}`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.firstName || !form.phone || !form.gender) {
      toast.error('Please fill required fields')
      return
    }
    setSaving(true)
    const uhid = generateUHID()
    const name = [form.firstName, form.lastName].filter(Boolean).join(' ')
    const { error } = await supabase.from('patients').insert({
      uhid,
      name,
      age: form.age ? parseInt(form.age) : null,
      gender: form.gender,
      phone: form.phone,
      email: form.email || null,
      chief_complaint: form.chiefComplaint || null,
      status: 'waiting',
      blood_group: form.bloodGroup || null,
      allergies: [],
    })
    setSaving(false)
    if (error) {
      toast.error('Registration failed: ' + error.message)
      return
    }
    toast.success(`Patient registered! UHID: ${uhid}`)
    navigate('/doctor/patients')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><UserPlus className="w-6 h-6" /> New Patient Registration</h1>
          <p className="page-subtitle">Register a new patient in the system</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="form-section">
          <h3 className="form-section-title">Personal Information</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="label">First Name *</label>
              <input value={form.firstName} onChange={e => update('firstName', e.target.value)} className="input" placeholder="Enter first name" required />
            </div>
            <div>
              <label className="label">Last Name</label>
              <input value={form.lastName} onChange={e => update('lastName', e.target.value)} className="input" placeholder="Enter last name" />
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input type="date" value={form.dob} onChange={e => update('dob', e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">Age</label>
              <input type="number" value={form.age} onChange={e => update('age', e.target.value)} className="input" placeholder="Age" />
            </div>
            <div>
              <label className="label">Gender *</label>
              <select value={form.gender} onChange={e => update('gender', e.target.value)} className="input" required>
                <option value="">Select</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Blood Group</label>
              <select value={form.bloodGroup} onChange={e => update('bloodGroup', e.target.value)} className="input">
                <option value="">Select</option>
                {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="form-section">
          <h3 className="form-section-title">Contact Information</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Phone *</label>
              <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)} className="input" placeholder="+91 9876543210" required />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" value={form.email} onChange={e => update('email', e.target.value)} className="input" placeholder="email@example.com" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <textarea value={form.address} onChange={e => update('address', e.target.value)} className="input min-h-[60px]" placeholder="Full address" />
            </div>
          </div>
        </div>

        {/* Clinical */}
        <div className="form-section">
          <h3 className="form-section-title">Clinical Information</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Department</label>
              <select value={form.department} onChange={e => update('department', e.target.value)} className="input">
                <option value="">Select department</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Referred By</label>
              <input value={form.referredBy} onChange={e => update('referredBy', e.target.value)} className="input" placeholder="Referring doctor/source" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Chief Complaint</label>
              <textarea value={form.chiefComplaint} onChange={e => update('chiefComplaint', e.target.value)} className="input min-h-[80px]" placeholder="Patient's main concern..." />
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Registering...
              </span>
            ) : (
              <><Save className="w-4 h-4" /> Register Patient</>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
