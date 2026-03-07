import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function PatientRegisterPage() {
  const navigate = useNavigate()
  const { register, isLoading } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    dob: '', gender: '', password: '', confirmPassword: '',
  })

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    if (!form.firstName || !form.email || !form.phone) {
      toast.error('Please fill all required fields')
      return
    }
    try {
      await register({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
        dob: form.dob || null,
        gender: form.gender,
      })
      toast.success('Account created! Please complete your profile.')
      navigate('/onboarding')
    } catch (err) {
      toast.error(err?.message || 'Registration failed. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to login
        </Link>

        <div className="card p-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-3xl">🦷</span>
            <div>
              <h1 className="text-2xl font-bold text-text">Patient Registration</h1>
              <p className="text-sm text-text-secondary">Create your DentaCare account</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">First Name *</label>
                <input value={form.firstName} onChange={e => update('firstName', e.target.value)} className="input" placeholder="Ramesh" required />
              </div>
              <div>
                <label className="label">Last Name</label>
                <input value={form.lastName} onChange={e => update('lastName', e.target.value)} className="input" placeholder="Kumar" />
              </div>
            </div>

            <div>
              <label className="label">Email *</label>
              <input type="email" value={form.email} onChange={e => update('email', e.target.value)} className="input" placeholder="ramesh@email.com" required />
            </div>

            <div>
              <label className="label">Phone *</label>
              <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)} className="input" placeholder="+91 9876543210" required />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Date of Birth</label>
                <input type="date" value={form.dob} onChange={e => update('dob', e.target.value)} className="input" />
              </div>
              <div>
                <label className="label">Gender</label>
                <select value={form.gender} onChange={e => update('gender', e.target.value)} className="input">
                  <option value="">Select</option>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="O">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="label">Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => update('password', e.target.value)}
                  className="input pr-10"
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="label">Confirm Password *</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={e => update('confirmPassword', e.target.value)}
                className="input"
                placeholder="Re-enter password"
                required
              />
            </div>

            <button type="submit" disabled={isLoading} className="btn btn-primary w-full py-2.5">
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating account...
                </span>
              ) : 'Create Account'}
            </button>

            <p className="text-center text-sm text-text-secondary">
              Already have an account? <Link to="/login" className="text-primary hover:underline font-medium">Sign in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
