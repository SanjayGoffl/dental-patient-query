import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, Stethoscope, User } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { ROLES, ROLE_LABELS } from '../../lib/constants'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, loginAsPatient, isLoading } = useAuthStore()
  const [mode, setMode] = useState('staff') // 'staff' or 'patient'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('junior_resident')
  const [showPassword, setShowPassword] = useState(false)

  const staffRoles = Object.entries(ROLE_LABELS).filter(([k]) => k !== 'patient')

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (mode === 'patient') {
        await loginAsPatient(email, password)
        toast.success('Welcome back!')
        navigate('/patient')
      } else {
        await login(email, password, role)
        toast.success(`Logged in as ${ROLE_LABELS[role]}`)
        navigate('/doctor')
      }
    } catch (err) {
      toast.error('Login failed')
    }
  }

  const handleQuickLogin = async (r) => {
    try {
      if (r === 'patient') {
        await loginAsPatient('patient@email.com', 'demo')
        toast.success('Welcome, Ramesh!')
        navigate('/patient')
      } else {
        await login('demo@dental.edu', 'demo', r)
        toast.success(`Logged in as ${ROLE_LABELS[r]}`)
        navigate('/doctor')
      }
    } catch {
      toast.error('Login failed')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-50 flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-sky-600 to-blue-800 text-white flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center text-2xl backdrop-blur-sm">
              🦷
            </div>
            <div>
              <h1 className="text-2xl font-bold">DentaCare OPD</h1>
              <p className="text-sky-200 text-sm">Case Sheet Management System</p>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div>
            <h2 className="text-3xl font-bold leading-tight">
              Complete Dental<br />Case Management
            </h2>
            <p className="text-sky-200 mt-4 leading-relaxed max-w-md">
              Streamline patient registration, case documentation, diagnosis, treatment planning, and prescription management with role-based workflows.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Digital Case Sheets', desc: 'Paperless documentation' },
              { label: 'AI Voice Assistant', desc: 'Hands-free queries' },
              { label: 'Role-Based Access', desc: '8 staff roles supported' },
              { label: 'Interactive Charts', desc: 'FDI dental notation' },
            ].map((f, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <div className="font-semibold text-sm">{f.label}</div>
                <div className="text-sky-300 text-xs mt-1">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-sky-300 text-xs">
          Built for VIT Dental College & Hospital
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center gap-2">
              <span className="text-3xl">🦷</span>
              <span className="text-xl font-bold text-text">DentaCare OPD</span>
            </div>
          </div>

          <div className="card p-8">
            <h2 className="text-2xl font-bold text-text mb-1">Welcome back</h2>
            <p className="text-text-secondary text-sm mb-6">Sign in to your account</p>

            {/* Mode Toggle */}
            <div className="flex bg-surface-alt rounded-lg p-1 mb-6">
              <button
                onClick={() => setMode('staff')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                  mode === 'staff' ? 'bg-white shadow-sm text-text' : 'text-text-secondary hover:text-text'
                }`}
              >
                <Stethoscope className="w-4 h-4" />
                Staff Login
              </button>
              <button
                onClick={() => setMode('patient')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-medium transition-all ${
                  mode === 'patient' ? 'bg-white shadow-sm text-text' : 'text-text-secondary hover:text-text'
                }`}
              >
                <User className="w-4 h-4" />
                Patient Login
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'staff' && (
                <div>
                  <label className="label">Role</label>
                  <select value={role} onChange={e => setRole(e.target.value)} className="input">
                    {staffRoles.map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={mode === 'patient' ? 'ramesh@email.com' : 'doctor@dental.edu'}
                  className="input"
                />
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={isLoading} className="btn btn-primary w-full py-2.5">
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </span>
                ) : 'Sign In'}
              </button>
            </form>

            {mode === 'patient' && (
              <p className="text-center text-sm text-text-secondary mt-4">
                Don't have an account?{' '}
                <Link to="/register" className="text-primary hover:underline font-medium">Register</Link>
              </p>
            )}
          </div>

          {/* Quick Login */}
          <div className="mt-6">
            <p className="text-center text-xs text-text-muted mb-3">Quick Demo Access</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {[
                { role: 'patient', label: 'Patient', color: 'bg-sky-100 text-sky-700 hover:bg-sky-200' },
                { role: 'reception', label: 'Reception', color: 'bg-gray-100 text-gray-700 hover:bg-gray-200' },
                { role: 'junior_resident', label: 'Jr. Resident', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
                { role: 'senior_resident', label: 'Sr. Resident', color: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
                { role: 'hod', label: 'HOD', color: 'bg-amber-100 text-amber-700 hover:bg-amber-200' },
              ].map(q => (
                <button
                  key={q.role}
                  onClick={() => handleQuickLogin(q.role)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${q.color}`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
