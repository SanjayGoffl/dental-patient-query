import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, Stethoscope, User } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { ROLES, ROLE_LABELS } from '../../lib/constants'
import toast from 'react-hot-toast'

const QUICK_LOGINS = [
  { role: 'reception',        email: 'reception@dental.edu',  password: 'reception123',  label: 'Reception',  color: 'bg-gray-100 text-gray-700 hover:bg-gray-200' },
  { role: 'op_incharge',      email: 'op@dental.edu',         password: 'op123',         label: 'OP Incharge', color: 'bg-green-100 text-green-700 hover:bg-green-200' },
  { role: 'senior_resident',  email: 'senior@dental.edu',     password: 'senior123',     label: 'Doctor',     color: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
  { role: 'hod',              email: 'hod@dental.edu',        password: 'hod123',        label: 'HOD',        color: 'bg-amber-100 text-amber-700 hover:bg-amber-200' },
  { role: 'radiology',        email: 'radiology@dental.edu',  password: 'radiology123',  label: 'Radiology',  color: 'bg-cyan-100 text-cyan-700 hover:bg-cyan-200' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, loginAsPatient, isLoading } = useAuthStore()
  const [mode, setMode] = useState('staff') // 'staff' or 'patient'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('senior_resident')
  const [showPassword, setShowPassword] = useState(false)

  const staffRoles = Object.entries(ROLE_LABELS).filter(([k]) => k !== 'patient' && k !== 'admin')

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
      toast.error('Login failed — check credentials')
    }
  }

  const handleQuickLogin = async (q) => {
    try {
      await login(q.email, q.password, q.role)
      toast.success(`Logged in as ${ROLE_LABELS[q.role]}`)
      navigate('/doctor')
    } catch {
      toast.error('Quick login failed')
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
              { label: 'Role-Based Access', desc: '6 staff roles supported' },
              { label: 'Interactive Charts', desc: 'FDI dental notation' },
            ].map((f, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                <div className="font-semibold text-sm">{f.label}</div>
                <div className="text-sky-300 text-xs mt-1">{f.desc}</div>
              </div>
            ))}
          </div>

          {/* Demo credentials */}
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-xs space-y-1">
            <div className="font-semibold mb-2 text-sky-200">Demo Credentials</div>
            <div className="text-sky-100">Patient: patient@example.com / patient123</div>
            <div className="text-sky-100">Doctor:  senior@dental.edu / senior123</div>
            <div className="text-sky-100">Admin:   admin@dental.edu / admin123</div>
          </div>
        </div>

        <div className="text-sky-300 text-xs">
          Built for VIT Dental College &amp; Hospital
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
                  placeholder={mode === 'patient' ? 'patient@example.com' : 'staff@dental.edu'}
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

            {mode === 'staff' && (
              <p className="text-center text-xs text-text-muted mt-4">
                Admin?{' '}
                <Link to="/admin/login" className="text-primary hover:underline">Admin Portal</Link>
              </p>
            )}
          </div>

          {/* Quick Login */}
          {mode === 'staff' && (
            <div className="mt-6">
              <p className="text-center text-xs text-text-muted mb-3">Quick Staff Demo Access</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {QUICK_LOGINS.map(q => (
                  <button
                    key={q.role}
                    onClick={() => handleQuickLogin(q)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${q.color}`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'patient' && (
            <div className="mt-4 text-center">
              <button
                onClick={async () => {
                  try {
                    await loginAsPatient('patient@example.com', 'patient123')
                    navigate('/patient')
                  } catch { toast.error('Demo patient login failed') }
                }}
                className="px-4 py-1.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
              >
                Demo Patient Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
