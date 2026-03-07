import { useState } from 'react'
import { UserPlus, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'

const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhrZWRiaWtlcHd1Zmh2Znh6Z3BrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MjgwNzY1MiwiZXhwIjoyMDg4MzgzNjUyfQ.MqdAmATi0NN4ufdpus1eRIOeMD45iLGOixHoaQpBmPc'
const SUPABASE_URL = 'https://xkedbikepwufhvfxzgpk.supabase.co'

const STAFF_ROLES = [
  { value: 'reception',       label: 'Reception' },
  { value: 'op_incharge',     label: 'OP In-Charge' },
  { value: 'senior_resident', label: 'Senior Resident (Doctor)' },
  { value: 'hod',             label: 'HOD' },
  { value: 'radiology',       label: 'Radiology' },
]

const EXISTING_ACCOUNTS = [
  { email: 'reception@dental.edu',  role: 'reception',       name: 'Reception Staff' },
  { email: 'op@dental.edu',         role: 'op_incharge',     name: 'OP Incharge' },
  { email: 'senior@dental.edu',     role: 'senior_resident', name: 'Dr. Senior Resident' },
  { email: 'hod@dental.edu',        role: 'hod',             name: 'HOD Professor' },
  { email: 'radiology@dental.edu',  role: 'radiology',       name: 'Radiology Staff' },
  { email: 'admin@dental.edu',      role: 'admin',           name: 'System Admin' },
]

export default function AdminStaffManagement() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'senior_resident' })
  const [showPassword, setShowPassword] = useState(false)
  const [creating, setCreating] = useState(false)

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.password || !form.role) {
      toast.error('All fields are required')
      return
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    setCreating(true)
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
          'apikey': SERVICE_ROLE_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          email_confirm: true,
          user_metadata: { name: form.name, role: form.role },
        }),
      })
      const data = await res.json()
      if (data.id) {
        toast.success(`Account created: ${form.email}`)
        setForm({ name: '', email: '', password: '', role: 'senior_resident' })
      } else {
        toast.error(data.message || data.msg || 'Failed to create account')
      }
    } catch (err) {
      toast.error('Network error — could not create account')
    }
    setCreating(false)
  }

  const roleLabel = (r) => STAFF_ROLES.find(s => s.value === r)?.label || r

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
        <p className="text-gray-500 text-sm mt-1">Create and manage staff accounts</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Account Form */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-5">
            <UserPlus className="w-5 h-5 text-red-500" />
            <h2 className="font-semibold text-gray-900">Create New Staff Account</h2>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                value={form.name}
                onChange={e => update('name', e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-sm"
                placeholder="Dr. John Smith"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => update('email', e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-sm"
                placeholder="staff@dental.edu"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select
                value={form.role}
                onChange={e => update('role', e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-sm"
              >
                {STAFF_ROLES.map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => update('password', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-sm pr-10"
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Staff Account'}
            </button>
          </form>
        </div>

        {/* Existing Accounts */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h2 className="font-semibold text-gray-900 mb-5">Existing Staff Accounts</h2>
          <div className="space-y-3">
            {EXISTING_ACCOUNTS.map((acc, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-700">
                    {acc.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-800">{acc.name}</div>
                    <div className="text-xs text-gray-400">{acc.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                    {roleLabel(acc.role)}
                  </span>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-amber-50 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-700">
              Default passwords: role name + "123" (e.g., reception123). Advise staff to change after first login.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
