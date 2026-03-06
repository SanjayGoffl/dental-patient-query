import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import { User, Mail, Phone, Calendar, Droplets, AlertTriangle, Edit3, Save, X } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user, updateProfile } = useAuthStore()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    name: user?.name || '', email: user?.email || '', phone: '9876543210',
    dob: '1981-05-15', gender: 'M', bloodGroup: 'B+',
    address: '42, MG Road, Chennai - 600028',
    emergencyContact: 'Lakshmi Kumar', emergencyPhone: '9876543211',
  })

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const handleSave = () => {
    updateProfile({ name: form.name, email: form.email })
    setEditing(false)
    toast.success('Profile updated successfully')
  }

  const allergies = ['Penicillin']
  const conditions = ['Hypertension']

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Manage your personal and medical information</p>
        </div>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="btn btn-secondary">
            <Edit3 className="w-4 h-4" /> Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => setEditing(false)} className="btn btn-secondary">
              <X className="w-4 h-4" /> Cancel
            </button>
            <button onClick={handleSave} className="btn btn-primary">
              <Save className="w-4 h-4" /> Save
            </button>
          </div>
        )}
      </div>

      {/* Profile Card */}
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
            {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'RK'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-text">{user?.name || 'Ramesh Kumar'}</h2>
            <p className="text-sm text-text-secondary">UHID: {user?.uhid || 'UHID-2024-001'}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label flex items-center gap-1"><User className="w-3.5 h-3.5" /> Full Name</label>
            {editing ? <input value={form.name} onChange={e => update('name', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.name}</p>}
          </div>
          <div>
            <label className="label flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email</label>
            {editing ? <input value={form.email} onChange={e => update('email', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.email}</p>}
          </div>
          <div>
            <label className="label flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Phone</label>
            {editing ? <input value={form.phone} onChange={e => update('phone', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.phone}</p>}
          </div>
          <div>
            <label className="label flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Date of Birth</label>
            {editing ? <input type="date" value={form.dob} onChange={e => update('dob', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.dob}</p>}
          </div>
          <div>
            <label className="label">Gender</label>
            {editing ? (
              <select value={form.gender} onChange={e => update('gender', e.target.value)} className="input">
                <option value="M">Male</option><option value="F">Female</option><option value="O">Other</option>
              </select>
            ) : <p className="text-sm text-text">{form.gender === 'M' ? 'Male' : form.gender === 'F' ? 'Female' : 'Other'}</p>}
          </div>
          <div>
            <label className="label flex items-center gap-1"><Droplets className="w-3.5 h-3.5" /> Blood Group</label>
            <p className="text-sm text-text font-medium">{form.bloodGroup}</p>
          </div>
        </div>
      </div>

      {/* Medical Info */}
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-danger" /> Allergies
          </h3>
          <div className="flex flex-wrap gap-2">
            {allergies.map(a => (
              <span key={a} className="badge bg-red-100 text-red-700">{a}</span>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-3">Medical Conditions</h3>
          <div className="flex flex-wrap gap-2">
            {conditions.map(c => (
              <span key={c} className="badge bg-yellow-100 text-yellow-700">{c}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Emergency Contact */}
      <div className="card p-6">
        <h3 className="font-semibold text-text mb-3">Emergency Contact</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Contact Name</label>
            <p className="text-sm text-text">{form.emergencyContact}</p>
          </div>
          <div>
            <label className="label">Phone</label>
            <p className="text-sm text-text">{form.emergencyPhone}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
