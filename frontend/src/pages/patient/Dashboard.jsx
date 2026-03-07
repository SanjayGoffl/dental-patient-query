import { useState, useEffect } from 'react'
import { Calendar, FileText, Clock, Bell, ArrowRight, Activity } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { supabase } from '../../lib/supabase'

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  const [upcomingAppts, setUpcomingAppts] = useState([])
  const [recentNotifs, setRecentNotifs] = useState([])
  const [queriesCount, setQueriesCount] = useState(0)

  useEffect(() => {
    if (!user) return

    const load = async () => {
      const [apptRes, notifRes, queriesRes] = await Promise.all([
        supabase.from('appointments').select('*').eq('patient_id', user.id).eq('status', 'waiting').order('appointment_date', { ascending: true }).limit(3),
        supabase.from('notifications').select('*').eq('patient_id', user.id).order('created_at', { ascending: false }).limit(3),
        supabase.from('patient_queries').select('*').eq('patient_id', user.id).neq('status', 'answered')
      ])

      if (apptRes.data) setUpcomingAppts(apptRes.data)
      if (notifRes.data) setRecentNotifs(notifRes.data)
      if (queriesRes.data) setQueriesCount(queriesRes.data.length || 0)
    }
    load()
  }, [user])

  const kpis = [
    { label: 'Upcoming Visits', value: String(upcomingAppts.length || 0), icon: Calendar, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Active Cases', value: '1', icon: Activity, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Reports Ready', value: '3', icon: FileText, color: 'text-accent', bg: 'bg-accent/10' },
    { label: 'Pending Queries', value: String(queriesCount), icon: Clock, color: 'text-warning', bg: 'bg-warning/10' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting */}
      <div className="bg-gradient-to-r from-sky-500 to-blue-600 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold">Hello, {user?.name?.split(' ')[0] || 'Patient'}!</h1>
        <p className="text-sky-100 mt-1 text-sm">{today}</p>
        <div className="flex gap-3 mt-4">
          <button onClick={() => navigate('/patient/appointments')} className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            Book Appointment
          </button>
          <button onClick={() => navigate('/patient/ai-assistant')} className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            Ask AI Assistant
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon
          return (
            <div key={i} className="card p-4 flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl ${kpi.bg} flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <div>
                <div className="text-2xl font-bold text-text">{kpi.value}</div>
                <div className="text-xs text-text-secondary">{kpi.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="font-semibold text-text">Upcoming Appointments</h2>
            <button onClick={() => navigate('/patient/appointments')} className="text-primary text-sm hover:underline flex items-center gap-1">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="card-body space-y-3">
            {upcomingAppts.length > 0 ? upcomingAppts.map(apt => (
              <div key={apt.id} className="flex items-center gap-4 p-3 rounded-lg bg-surface-alt">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex flex-col items-center justify-center">
                  <div className="text-xs font-bold text-primary">{(apt.appointment_date || '').split('-')[2]}</div>
                  <div className="text-[10px] text-primary/70">
                    {apt.appointment_date ? new Date(apt.appointment_date).toLocaleDateString('en-US', { month: 'short' }) : 'Mar'}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm text-text">{apt.doctor_name}</div>
                  <div className="text-xs text-text-secondary">{apt.appointment_time} - {apt.department}</div>
                </div>
                <span className="badge badge-review">{apt.appointment_type}</span>
              </div>
            )) : (
              <p className="text-sm text-text-muted py-4 text-center">No upcoming appointments</p>
            )}
          </div>
        </div>

        {/* Notifications */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h2 className="font-semibold text-text flex items-center gap-2">
              <Bell className="w-4 h-4" /> Notifications
            </h2>
          </div>
          <div className="card-body space-y-3">
            {recentNotifs.length > 0 ? recentNotifs.map(n => (
              <div key={n.id} className="flex items-start gap-3 p-3 rounded-lg bg-surface-alt">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.type === 'warning' ? 'bg-warning' : n.type === 'success' ? 'bg-success' : n.type === 'danger' ? 'bg-danger' : 'bg-info'
                  }`} />
                <div className="flex-1">
                  <div className="font-medium text-sm text-text">{n.title}</div>
                  <div className="text-xs text-text-secondary mt-0.5">{n.message}</div>
                  <div className="text-[10px] text-text-muted mt-1">{n.created_at?.slice(0, 10)}</div>
                </div>
              </div>
            )) : (
              <p className="text-sm text-text-muted py-4 text-center">No new notifications</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="font-semibold text-text mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'View Dental Chart', path: '/patient/dental-chart', icon: '🦷' },
            { label: 'Upload Reports', path: '/patient/upload', icon: '📄' },
            { label: 'AI Health Check', path: '/patient/ai-assistant', icon: '🤖' },
            { label: 'Ask a Doctor', path: '/patient/ask-doctor', icon: '💬' },
          ].map((action, i) => (
            <button key={i} onClick={() => navigate(action.path)}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-surface-alt hover:border-primary/30 transition-all">
              <span className="text-2xl">{action.icon}</span>
              <span className="text-sm font-medium text-text">{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
