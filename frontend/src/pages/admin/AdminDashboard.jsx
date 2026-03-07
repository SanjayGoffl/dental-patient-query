import { useEffect, useState } from 'react'
import { Users, Calendar, Activity, TrendingUp, Clock, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalPatients: 0,
    todayAppointments: 0,
    pendingApprovals: 0,
    completedToday: 0,
    totalInvestigations: 0,
    answeredQueries: 0,
  })
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    const today = new Date().toISOString().split('T')[0]
    const [
      { count: totalPatients },
      { count: todayAppts },
      { count: pendingApprovals },
      { count: completedToday },
      { count: totalInvestigations },
      { count: answeredQueries },
      { data: recentAppts },
    ] = await Promise.all([
      supabase.from('patients').select('*', { count: 'exact', head: true }),
      supabase.from('appointments').select('*', { count: 'exact', head: true }).eq('appointment_date', today),
      supabase.from('approvals').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('appointments').select('*', { count: 'exact', head: true }).eq('appointment_date', today).eq('status', 'completed'),
      supabase.from('investigations').select('*', { count: 'exact', head: true }),
      supabase.from('patient_queries').select('*', { count: 'exact', head: true }).eq('status', 'answered'),
      supabase.from('appointments').select('patient_name, appointment_date, appointment_type, status, created_at').order('created_at', { ascending: false }).limit(8),
    ])

    setStats({
      totalPatients: totalPatients || 0,
      todayAppointments: todayAppts || 0,
      pendingApprovals: pendingApprovals || 0,
      completedToday: completedToday || 0,
      totalInvestigations: totalInvestigations || 0,
      answeredQueries: answeredQueries || 0,
    })
    setRecentActivity(recentAppts || [])
    setLoading(false)
  }

  const kpis = [
    { label: 'Total Patients', value: stats.totalPatients, icon: Users, color: 'bg-blue-50 text-blue-600', iconBg: 'bg-blue-100' },
    { label: "Today's Appointments", value: stats.todayAppointments, icon: Calendar, color: 'bg-green-50 text-green-600', iconBg: 'bg-green-100' },
    { label: 'Pending Approvals', value: stats.pendingApprovals, icon: Clock, color: 'bg-amber-50 text-amber-600', iconBg: 'bg-amber-100' },
    { label: 'Completed Today', value: stats.completedToday, icon: CheckCircle, color: 'bg-emerald-50 text-emerald-600', iconBg: 'bg-emerald-100' },
    { label: 'Investigations', value: stats.totalInvestigations, icon: Activity, color: 'bg-purple-50 text-purple-600', iconBg: 'bg-purple-100' },
    { label: 'Answered Queries', value: stats.answeredQueries, icon: TrendingUp, color: 'bg-cyan-50 text-cyan-600', iconBg: 'bg-cyan-100' },
  ]

  const statusColor = {
    scheduled: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    pending_approval: 'bg-amber-100 text-amber-700',
    cancelled: 'bg-red-100 text-red-700',
    waiting: 'bg-orange-100 text-orange-700',
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">System overview — {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-5 animate-pulse h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {kpis.map((kpi, i) => {
            const Icon = kpi.icon
            return (
              <div key={i} className={`rounded-xl p-5 ${kpi.color}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-9 h-9 rounded-lg ${kpi.iconBg} flex items-center justify-center`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-3xl font-bold">{kpi.value}</span>
                </div>
                <div className="text-sm font-medium">{kpi.label}</div>
              </div>
            )
          })}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Recent Appointment Activity</h2>
        {recentActivity.length === 0 ? (
          <p className="text-gray-400 text-sm">No recent appointments</p>
        ) : (
          <div className="space-y-2">
            {recentActivity.map((a, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <div className="text-sm font-medium text-gray-800">{a.patient_name}</div>
                  <div className="text-xs text-gray-400">{a.appointment_type} · {a.appointment_date}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor[a.status] || 'bg-gray-100 text-gray-600'}`}>
                  {a.status?.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
