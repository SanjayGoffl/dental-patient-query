import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Users, Calendar, Bell, Settings, HelpCircle, LogOut,
  FilePlus, Stethoscope, ScanLine, Microscope, ClipboardCheck, ListChecks,
  FileSignature, Pill, Menu, Search, ChevronDown, UserCog,
  HeartPulse, UserPlus, Kanban, ScanSearch, ShieldCheck, BarChart3,
  X, Image
} from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useAppStore } from '../store/appStore'
import { ROLE_LABELS, ROLES } from '../lib/constants'
import { MOCK_USERS } from '../lib/mockData'

const SIDEBAR_MENUS = {
  junior_resident: [
    { section: 'Main' },
    { id: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
    { id: '/doctor/patients', label: 'Patients', icon: Users },
    { section: 'Clinical' },
    { id: '/doctor/case-history', label: 'New Case Entry', icon: FilePlus },
    { id: '/doctor/clinical-exam', label: 'Clinical Exam', icon: Stethoscope },
    { id: '/doctor/dental-chart', label: 'Dental Chart', icon: ScanLine },
    { id: '/doctor/investigations', label: 'Investigations', icon: Microscope },
    { id: '/doctor/diagnosis', label: 'Diagnosis', icon: ClipboardCheck },
    { id: '/doctor/treatment-plan', label: 'Treatment Plan', icon: ListChecks },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Calendar', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
  senior_resident: [
    { section: 'Main' },
    { id: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
    { id: '/doctor/patients', label: 'Patients', icon: Users },
    { section: 'Clinical' },
    { id: '/doctor/approvals', label: 'Pending Approvals', icon: ClipboardCheck, badge: 4 },
    { id: '/doctor/case-history', label: 'Case Review', icon: ScanSearch },
    { id: '/doctor/diagnosis', label: 'Diagnosis', icon: ClipboardCheck },
    { id: '/doctor/treatment-plan', label: 'Treatment Plans', icon: ListChecks },
    { id: '/doctor/consent', label: 'Consent Mgmt', icon: FileSignature },
    { section: 'Supervision' },
    { id: '/doctor/dental-chart', label: 'Dental Chart', icon: ScanLine },
    { id: '/doctor/investigations', label: 'Investigations', icon: Microscope },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Calendar', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
  asst_professor: [
    { section: 'Main' },
    { id: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
    { id: '/doctor/patients', label: 'All Cases', icon: Users },
    { section: 'Approvals & Review' },
    { id: '/doctor/approvals', label: 'Approvals Queue', icon: ClipboardCheck, badge: 4 },
    { id: '/doctor/treatment-plan', label: 'Treatment Plans', icon: ListChecks },
    { id: '/doctor/prescription', label: 'Prescriptions', icon: Pill },
    { id: '/doctor/consent', label: 'Consents', icon: FileSignature },
    { section: 'Clinical' },
    { id: '/doctor/dental-chart', label: 'Dental Chart', icon: ScanLine },
    { id: '/doctor/investigations', label: 'Investigations', icon: Microscope },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Calendar', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
  assoc_professor: [
    { section: 'Main' },
    { id: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
    { id: '/doctor/patients', label: 'All Cases', icon: Users },
    { section: 'Approvals & Review' },
    { id: '/doctor/approvals', label: 'Approvals Queue', icon: ClipboardCheck, badge: 4 },
    { id: '/doctor/treatment-plan', label: 'Treatment Plans', icon: ListChecks },
    { id: '/doctor/prescription', label: 'Prescriptions', icon: Pill },
    { section: 'Clinical' },
    { id: '/doctor/dental-chart', label: 'Dental Chart', icon: ScanLine },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Calendar', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
  hod: [
    { section: 'Main' },
    { id: '/doctor', label: 'Dept Dashboard', icon: LayoutDashboard },
    { id: '/doctor/patients', label: 'All Cases', icon: Users },
    { section: 'Oversight' },
    { id: '/doctor/approvals', label: 'Critical Approvals', icon: ShieldCheck, badge: 2 },
    { id: '/doctor/treatment-plan', label: 'Treatment Plans', icon: ListChecks },
    { id: '/doctor/prescription', label: 'Prescriptions', icon: Pill },
    { section: 'Analytics' },
    { id: '/doctor/analytics', label: 'Performance', icon: BarChart3 },
    { id: '/doctor/queue', label: 'Department Queue', icon: Kanban },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Calendar', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
  op_incharge: [
    { section: 'Main' },
    { id: '/doctor', label: 'OP Dashboard', icon: LayoutDashboard },
    { id: '/doctor/queue', label: 'Patient Queue', icon: Kanban },
    { section: 'Patient Care' },
    { id: '/doctor/vital-signs', label: 'Vital Signs', icon: HeartPulse },
    { id: '/doctor/patients', label: 'Patients', icon: Users },
    { id: '/doctor/register', label: 'Registration', icon: UserPlus },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Appointments', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
  reception: [
    { section: 'Main' },
    { id: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
    { id: '/doctor/patients', label: 'Patients', icon: Users },
    { section: 'Registration' },
    { id: '/doctor/register', label: 'New Registration', icon: UserPlus },
    { id: '/doctor/queue', label: 'Queue', icon: Kanban },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Appointments', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
  radiology: [
    { section: 'Main' },
    { id: '/doctor', label: 'Dashboard', icon: LayoutDashboard },
    { section: 'Imaging' },
    { id: '/doctor/radiology-queue', label: 'Imaging Requests', icon: ScanSearch, badge: 3 },
    { id: '/doctor/patients', label: 'Patients', icon: Users },
    { section: 'Schedule' },
    { id: '/doctor/appointments', label: 'Calendar', icon: Calendar },
    { id: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: 3 },
    { section: '' },
    { id: '/doctor/settings', label: 'Settings', icon: Settings },
  ],
}

export default function DoctorLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout, switchRole } = useAuthStore()
  const { sidebarOpen, toggleSidebar, notifications, subscribeRealtime, unsubscribeRealtime } = useAppStore()
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    subscribeRealtime(user?.id)
    return () => { unsubscribeRealtime() }
  }, [user?.id])

  const role = user?.role || 'junior_resident'
  const menuItems = SIDEBAR_MENUS[role] || SIDEBAR_MENUS.junior_resident
  const unreadCount = notifications.filter(n => !n.read).length

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const handleSwitchRole = (newRole) => {
    switchRole(newRole)
    setRoleDropdownOpen(false)
    navigate('/doctor')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-surface-alt">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-0 lg:w-20'} bg-sidebar text-white flex flex-col transition-all duration-300 overflow-hidden fixed lg:relative h-full z-40 ${mobileMenuOpen ? 'w-64' : ''}`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
          <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center text-lg font-bold shrink-0">
            D
          </div>
          {(sidebarOpen || mobileMenuOpen) && (
            <div className="overflow-hidden">
              <div className="font-bold text-sm whitespace-nowrap">DentaCare OPD</div>
              <div className="text-[10px] text-gray-400 whitespace-nowrap">Case Management</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {menuItems.map((item, i) => {
            if (item.section !== undefined) {
              if (!item.section) return <div key={i} className="mt-auto pt-4" />
              return (sidebarOpen || mobileMenuOpen) ? (
                <div key={i} className="px-3 pt-5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
                  {item.section}
                </div>
              ) : <div key={i} className="my-2 border-t border-white/5" />
            }

            const Icon = item.icon
            const isActive = location.pathname === item.id

            return (
              <div
                key={i}
                onClick={() => { navigate(item.id); setMobileMenuOpen(false) }}
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                title={!sidebarOpen ? item.label : undefined}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {(sidebarOpen || mobileMenuOpen) && (
                  <>
                    <span className="flex-1 whitespace-nowrap">{item.label}</span>
                    {item.badge && (
                      <span className="bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </nav>

        {/* User info */}
        {(sidebarOpen || mobileMenuOpen) && (
          <div className="p-3 border-t border-white/10">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="w-8 h-8 rounded-full bg-primary/30 flex items-center justify-center text-xs font-bold text-primary-light shrink-0">
                {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'DC'}
              </div>
              <div className="overflow-hidden">
                <div className="text-sm font-medium truncate">{user?.name || 'Doctor'}</div>
                <div className="text-[10px] text-gray-400 truncate">{ROLE_LABELS[role]}</div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-border px-4 lg:px-6 h-14 flex items-center gap-4 shrink-0">
          <button onClick={() => { toggleSidebar(); setMobileMenuOpen(!mobileMenuOpen) }} className="p-1.5 rounded-lg hover:bg-gray-100 lg:block">
            <Menu className="w-5 h-5 text-text-secondary" />
          </button>

          <div className="flex-1" />

          <div className="relative hidden sm:block max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input type="text" placeholder="Search patients, cases..." className="input pl-9 py-1.5 text-sm bg-surface-alt" />
          </div>

          <button onClick={() => navigate('/doctor/notifications')} className="relative p-2 rounded-lg hover:bg-gray-100">
            <Bell className="w-5 h-5 text-text-secondary" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-danger text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Role Switcher */}
          <div className="relative">
            <button
              onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-100 text-sm"
            >
              <UserCog className="w-4 h-4 text-text-secondary" />
              <span className="hidden sm:inline text-text-secondary">{ROLE_LABELS[role]}</span>
              <ChevronDown className="w-3 h-3 text-text-muted" />
            </button>
            {roleDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setRoleDropdownOpen(false)} />
                <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl shadow-xl border border-border z-50 py-1 animate-fade-in">
                  {Object.entries(MOCK_USERS).filter(([k]) => k !== 'patient').map(([key, u]) => (
                    <button
                      key={key}
                      onClick={() => handleSwitchRole(key)}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 ${role === key ? 'bg-primary/5 text-primary font-medium' : ''}`}
                    >
                      <span className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold">{u.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</span>
                      <div>
                        <div>{u.name}</div>
                        <div className="text-[10px] text-text-muted">{ROLE_LABELS[key]}</div>
                      </div>
                    </button>
                  ))}
                  <div className="border-t border-border mt-1 pt-1">
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
