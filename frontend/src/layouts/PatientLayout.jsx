import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Calendar, FileText, Mic, MessageSquare, User, Bell,
  Settings, LogOut, Menu, ScanLine, Upload, Bot, X, Pill
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useAppStore } from '../store/appStore'

const PATIENT_MENU = [
  { section: 'Main' },
  { id: '/patient', label: 'Dashboard', icon: LayoutDashboard },
  { id: '/patient/appointments', label: 'Appointments', icon: Calendar },
  { section: 'Health' },
  { id: '/patient/reports', label: 'My Reports', icon: FileText },
  { id: '/patient/prescriptions', label: 'Prescriptions', icon: Pill },
  { id: '/patient/dental-chart', label: 'Dental Chart', icon: ScanLine },
  { id: '/patient/upload', label: 'Upload Reports', icon: Upload },
  { section: 'AI Assistant' },
  { id: '/patient/ai-assistant', label: 'AI Assistant', icon: Bot },
  { id: '/patient/ask-doctor', label: 'Ask Doctor', icon: MessageSquare },
  { section: '' },
  { id: '/patient/profile', label: 'Profile', icon: User },
  { id: '/patient/notifications', label: 'Notifications', icon: Bell },
  { id: '/patient/settings', label: 'Settings', icon: Settings },
]

export default function PatientLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { notifications, subscribeRealtime, unsubscribeRealtime } = useAppStore()

  useEffect(() => {
    subscribeRealtime(user?.id)
    return () => { unsubscribeRealtime() }
  }, [user?.id])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const unreadCount = notifications.filter(n => !n.is_read).length

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-surface-alt">
      {/* Sidebar */}
      <aside className={`w-64 bg-gradient-to-b from-sky-900 to-sky-950 text-white flex flex-col fixed lg:relative h-full z-40 transition-transform duration-300 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
          <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center text-lg">
            🦷
          </div>
          <div>
            <div className="font-bold text-sm">DentaCare</div>
            <div className="text-[10px] text-sky-300">Patient Portal</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {PATIENT_MENU.map((item, i) => {
            if (item.section !== undefined) {
              if (!item.section) return <div key={i} className="mt-auto pt-4" />
              return (
                <div key={i} className="px-3 pt-5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-sky-400/60">
                  {item.section}
                </div>
              )
            }

            const Icon = item.icon
            const isActive = location.pathname === item.id

            return (
              <div
                key={i}
                onClick={() => { navigate(item.id); setMobileMenuOpen(false) }}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm cursor-pointer transition-colors ${isActive ? 'bg-white/15 text-white font-medium' : 'text-sky-200 hover:bg-white/5 hover:text-white'}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{item.label}</span>
              </div>
            )
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-sky-600 flex items-center justify-center text-xs font-bold">
              {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'RK'}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-sm font-medium truncate">{user?.name || 'Patient'}</div>
              <div className="text-[10px] text-sky-300 truncate">{user?.uhid || 'UHID-2024-001'}</div>
            </div>
            <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-white/10" title="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-border px-4 lg:px-6 h-14 flex items-center gap-4 shrink-0">
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-1.5 rounded-lg hover:bg-gray-100 lg:hidden">
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold text-text">Patient Portal</h1>
          <div className="flex-1" />
          <button onClick={() => navigate('/patient/notifications')} className="relative p-2 rounded-lg hover:bg-gray-100">
            <Bell className="w-5 h-5 text-text-secondary" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-danger text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
