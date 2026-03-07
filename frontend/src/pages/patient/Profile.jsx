import { useState, useEffect } from 'react'
import { useAuthStore } from '../../store/authStore'
import { supabase } from '../../lib/supabase'
import { User, Mail, Phone, Calendar, Droplets, AlertTriangle, Edit3, Save, X } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user, updateProfile } = useAuthStore()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({
    name: '', email: '', phone: '',
    dob: '', gender: '', bloodGroup: '',
    emergencyName: '', emergencyPhone: '',
  })

  const load = async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('patient_profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      if (error && error.code !== 'PGRST116') throw error
      setProfile(data)

      let emergencyName = ''
      let emergencyPhone = ''
      if (data?.emergency_contact) {
        try {
          const ec = JSON.parse(data.emergency_contact)
          emergencyName = ec.name || ''
          emergencyPhone = ec.phone || ''
        } catch {
          emergencyName = data.emergency_contact
        }
      }

      setForm({
        name: data?.name || user?.name || '',
        email: data?.email || user?.email || '',
        phone: data?.phone || '',
        dob: data?.dob || '',
        gender: data?.gender || '',
        bloodGroup: data?.blood_group || '',
        emergencyName,
        emergencyPhone,
      })
    } catch (err) {
      console.error(err)
      toast.error('Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user?.id])

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const handleSave = async () => {
    try {
      const emergencyContact = JSON.stringify({
        name: form.emergencyName,
        phone: form.emergencyPhone,
      })
      await updateProfile({
        name: form.name,
        phone: form.phone,
        dob: form.dob || null,
        gender: form.gender,
        blood_group: form.bloodGroup,
        emergency_contact: emergencyContact,
      })
      await load()
      setEditing(false)
      toast.success('Profile updated successfully')
    } catch (err) {
      console.error(err)
      toast.error('Failed to update profile')
    }
  }

  // Parse medical_history JSON for display
  let medHistory = {}
  if (profile?.medical_history) {
    try { medHistory = JSON.parse(profile.medical_history) } catch {}
  }
  const allergies = medHistory.allergies?.length ? medHistory.allergies : null
  const conditions = medHistory.existingConditions?.length ? medHistory.existingConditions : null

  if (loading) {
    return <div className="card p-12 text-center text-text-secondary">Loading profile...</div>
  }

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
            <button onClick={() => { setEditing(false); load() }} className="btn btn-secondary">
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
            {form.name?.split(' ').map((n, i) => i < 2 ? n[0] : '').join('') || 'U'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-text">{form.name || 'Patient'}</h2>
            <p className="text-sm text-text-secondary">Patient ID: {user?.id?.substring(0, 8).toUpperCase()}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label flex items-center gap-1"><User className="w-3.5 h-3.5" /> Full Name</label>
            {editing ? <input value={form.name} onChange={e => update('name', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.name || '-'}</p>}
          </div>
          <div>
            <label className="label flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email</label>
            <p className="text-sm text-text">{form.email || '-'}</p>
          </div>
          <div>
            <label className="label flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Phone</label>
            {editing ? <input value={form.phone} onChange={e => update('phone', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.phone || '-'}</p>}
          </div>
          <div>
            <label className="label flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Date of Birth</label>
            {editing ? <input type="date" value={form.dob} onChange={e => update('dob', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.dob || '-'}</p>}
          </div>
          <div>
            <label className="label">Gender</label>
            {editing ? (
              <select value={form.gender} onChange={e => update('gender', e.target.value)} className="input">
                <option value="">Select</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
            ) : <p className="text-sm text-text">{form.gender === 'M' ? 'Male' : form.gender === 'F' ? 'Female' : form.gender === 'O' ? 'Other' : '-'}</p>}
          </div>
          <div>
            <label className="label flex items-center gap-1"><Droplets className="w-3.5 h-3.5" /> Blood Group</label>
            {editing ? <input value={form.bloodGroup} onChange={e => update('bloodGroup', e.target.value)} className="input" placeholder="e.g. B+" />
              : <p className="text-sm text-text font-medium">{form.bloodGroup || '-'}</p>}
          </div>
        </div>
      </div>

      {/* Medical Info */}
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-danger" /> Allergies
          </h3>
          {allergies ? (
            <div className="flex flex-wrap gap-2">
              {allergies.map(a => (
                <span key={a} className="badge bg-red-100 text-red-700">{a}</span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">None recorded. Complete onboarding to add.</p>
          )}
        </div>
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-3">Medical Conditions</h3>
          {conditions ? (
            <div className="flex flex-wrap gap-2">
              {conditions.map(c => (
                <span key={c} className="badge bg-yellow-100 text-yellow-700">{c}</span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">None recorded. Complete onboarding to add.</p>
          )}
        </div>
      </div>

      {/* Emergency Contact */}
      <div className="card p-6">
        <h3 className="font-semibold text-text mb-3">Emergency Contact</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Contact Name</label>
            {editing ? <input value={form.emergencyName} onChange={e => update('emergencyName', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.emergencyName || '-'}</p>}
          </div>
          <div>
            <label className="label">Phone</label>
            {editing ? <input value={form.emergencyPhone} onChange={e => update('emergencyPhone', e.target.value)} className="input" />
              : <p className="text-sm text-text">{form.emergencyPhone || '-'}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
