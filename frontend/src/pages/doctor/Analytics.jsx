import { useState, useEffect } from 'react'
import { BarChart3, TrendingUp, Users, Calendar, Activity, Clock, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts'
import { supabase } from '../../lib/supabase'
import KPICard from '../../components/shared/KPICard'

const DEPT_COLORS = ['#0ea5e9', '#8b5cf6', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#14b8a6']

export default function Analytics() {
  const [loading, setLoading] = useState(true)
  const [kpis, setKpis] = useState({ total: 0, active: 0 })
  const [monthlyData, setMonthlyData] = useState([])
  const [deptData, setDeptData] = useState([])
  const [weeklyData, setWeeklyData] = useState([])
  const [staffPerf, setStaffPerf] = useState([])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [patientsRes, apptRes, queueRes] = await Promise.all([
          supabase.from('patients').select('id, status, assigned_to, created_at'),
          supabase.from('staff_appointments').select('id, department, appointment_date, status'),
          supabase.from('queue_entries').select('id, status, doctor_name, queue_date'),
        ])

        const patients = patientsRes.data || []
        const appts = apptRes.data || []
        const queue = queueRes.data || []

        // KPIs
        const active = patients.filter(p => ['treatment', 'pending', 'draft', 'review'].includes(p.status)).length
        setKpis({ total: patients.length, active })

        // Monthly data — group appointments by month
        const byMonth = {}
        appts.forEach(a => {
          if (!a.appointment_date) return
          const m = a.appointment_date.slice(0, 7)
          if (!byMonth[m]) byMonth[m] = { patients: 0, treatments: 0 }
          byMonth[m].patients++
          if (a.status === 'completed') byMonth[m].treatments++
        })
        const monthlyArr = Object.entries(byMonth)
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-6)
          .map(([month, vals]) => ({
            month: new Date(month + '-01').toLocaleString('default', { month: 'short' }),
            ...vals,
          }))
        setMonthlyData(monthlyArr)

        // Department distribution
        const byDept = {}
        appts.forEach(a => {
          if (!a.department) return
          byDept[a.department] = (byDept[a.department] || 0) + 1
        })
        const deptArr = Object.entries(byDept).map(([name, value], i) => ({
          name, value, color: DEPT_COLORS[i % DEPT_COLORS.length],
        }))
        setDeptData(deptArr)

        // Weekly data — group queue by day of week
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        const byDay = {}
        queue.forEach(q => {
          if (!q.queue_date) return
          const d = dayNames[new Date(q.queue_date).getDay()]
          if (!byDay[d]) byDay[d] = { day: d, patients: 0 }
          byDay[d].patients++
        })
        const weeklyArr = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => byDay[d] || { day: d, patients: 0 })
        setWeeklyData(weeklyArr)

        // Staff performance — group by assigned_to
        const byStaff = {}
        patients.forEach(p => {
          if (!p.assigned_to) return
          if (!byStaff[p.assigned_to]) byStaff[p.assigned_to] = { name: p.assigned_to, cases: 0, approved: 0, pending: 0 }
          byStaff[p.assigned_to].cases++
          if (p.status === 'approved' || p.status === 'completed') byStaff[p.assigned_to].approved++
          else byStaff[p.assigned_to].pending++
        })
        setStaffPerf(Object.values(byStaff))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const kpiCards = [
    { label: 'Total Patients', value: String(kpis.total), icon: Users, color: 'text-primary', bg: 'bg-primary/10', trend: 'up' },
    { label: 'Active Cases', value: String(kpis.active), icon: Activity, color: 'text-success', bg: 'bg-success/10', trend: 'up' },
    { label: 'Appointments', value: String(monthlyData.reduce((s, m) => s + m.patients, 0)), icon: Calendar, color: 'text-warning', bg: 'bg-warning/10', trend: 'up' },
    { label: 'Completion Rate', value: kpis.total ? `${Math.round((kpis.total - kpis.active) / kpis.total * 100)}%` : '0%', icon: TrendingUp, color: 'text-accent', bg: 'bg-accent/10', trend: 'up' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><BarChart3 className="w-6 h-6" /> Department Analytics</h1>
          <p className="page-subtitle">Performance metrics and insights</p>
        </div>
        {loading && <RefreshCw className="w-5 h-5 text-text-muted animate-spin" />}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi, i) => <KPICard key={i} {...kpi} />)}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Monthly Patient & Case Trends</h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="patients" fill="#0ea5e9" radius={[4, 4, 0, 0]} name="Appointments" />
                <Bar dataKey="treatments" fill="#22c55e" radius={[4, 4, 0, 0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm">No appointment data yet</div>
          )}
        </div>

        {/* Department Distribution */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Cases by Department</h3>
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={deptData} cx="50%" cy="50%" outerRadius={100} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {deptData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm">No department data yet</div>
          )}
        </div>

        {/* Weekly Trend */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Weekly Patient Flow</h3>
          {weeklyData.some(d => d.patients > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="patients" stroke="#0ea5e9" strokeWidth={2} name="Patients" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-text-muted text-sm">No queue data yet</div>
          )}
        </div>

        {/* Staff Performance */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Staff Performance</h3>
          {staffPerf.length > 0 ? (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Total Cases</th>
                    <th>Approved</th>
                    <th>Pending</th>
                    <th>Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {staffPerf.map(s => (
                    <tr key={s.name}>
                      <td className="font-medium text-sm">{s.name}</td>
                      <td className="text-sm">{s.cases}</td>
                      <td className="text-sm text-success">{s.approved}</td>
                      <td className="text-sm text-warning">{s.pending}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[80px]">
                            <div className="bg-success rounded-full h-2"
                              style={{ width: `${s.cases ? (s.approved / s.cases * 100) : 0}%` }} />
                          </div>
                          <span className="text-xs text-text-secondary">
                            {s.cases ? (s.approved / s.cases * 100).toFixed(0) : 0}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center text-text-muted text-sm">No staff data yet</div>
          )}
        </div>
      </div>
    </div>
  )
}
