import { useState, useEffect } from 'react'
import { BarChart3, TrendingUp, Users, Calendar, Activity, Clock, RefreshCw } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts'
import { analyticsService } from '../../lib/api'
import KPICard from '../../components/shared/KPICard'

const DEFAULT_MONTHLY = [
  { month: 'Sep', patients: 42, cases: 38, treatments: 30 },
  { month: 'Oct', patients: 55, cases: 48, treatments: 42 },
  { month: 'Nov', patients: 48, cases: 44, treatments: 36 },
  { month: 'Dec', patients: 62, cases: 56, treatments: 50 },
  { month: 'Jan', patients: 58, cases: 52, treatments: 45 },
  { month: 'Feb', patients: 65, cases: 60, treatments: 48 },
]

const DEPT_DATA = [
  { name: 'Conservative', value: 35, color: '#0ea5e9' },
  { name: 'Oral Surgery', value: 20, color: '#8b5cf6' },
  { name: 'Prosthodontics', value: 18, color: '#22c55e' },
  { name: 'Pedodontics', value: 12, color: '#f59e0b' },
  { name: 'Orthodontics', value: 10, color: '#ef4444' },
  { name: 'Periodontics', value: 5, color: '#06b6d4' },
]

const WEEKLY_TREND = [
  { day: 'Mon', patients: 12, avgWait: 15 },
  { day: 'Tue', patients: 18, avgWait: 22 },
  { day: 'Wed', patients: 15, avgWait: 18 },
  { day: 'Thu', patients: 20, avgWait: 25 },
  { day: 'Fri', patients: 16, avgWait: 20 },
  { day: 'Sat', patients: 8, avgWait: 10 },
]

export default function Analytics() {
  const [loading, setLoading] = useState(true)
  const [kpiData, setKpiData] = useState(null)
  const [monthlyData, setMonthlyData] = useState(DEFAULT_MONTHLY)
  const [staffPerf, setStaffPerf] = useState([
    { name: 'Dr. Diva C.', cases: 28, approved: 25, pending: 3 },
    { name: 'Dr. Nithi G.', cases: 22, approved: 20, pending: 2 },
    { name: 'Dr. Pranila', cases: 18, approved: 16, pending: 2 },
    { name: 'Dr. Varshinee', cases: 15, approved: 14, pending: 1 },
  ])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [dashRes, monthlyRes, staffRes] = await Promise.all([
          analyticsService.getDashboard(),
          analyticsService.getMonthlyTrends(6),
          analyticsService.getStaffPerformance(),
        ])
        if (dashRes?.kpis) setKpiData(dashRes.kpis)
        if (monthlyRes?.data?.length) setMonthlyData(monthlyRes.data)
        if (staffRes?.data?.length) setStaffPerf(staffRes.data)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const kpis = [
    { label: 'Total Patients', value: String(kpiData?.total_patients || 330), change: '+12% vs last month', icon: Users, color: 'text-primary', bg: 'bg-primary/10', trend: 'up' },
    { label: 'Active Cases', value: String(kpiData?.active_cases || 48), change: '+8 this week', icon: Activity, color: 'text-success', bg: 'bg-success/10', trend: 'up' },
    { label: 'Avg Wait Time', value: '18m', change: '-3m improvement', icon: Clock, color: 'text-warning', bg: 'bg-warning/10', trend: 'up' },
    { label: 'Completion Rate', value: '89%', change: '+4% vs last month', icon: TrendingUp, color: 'text-accent', bg: 'bg-accent/10', trend: 'up' },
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
        {kpis.map((kpi, i) => <KPICard key={i} {...kpi} />)}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Monthly Patient & Case Trends</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="patients" fill="#0ea5e9" radius={[4, 4, 0, 0]} name="Patients" />
              <Bar dataKey="treatments" fill="#22c55e" radius={[4, 4, 0, 0]} name="Treatments" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Department Distribution */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Cases by Department</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={DEPT_DATA} cx="50%" cy="50%" outerRadius={100} dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {DEPT_DATA.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly Trend */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Weekly Patient Flow & Wait Times</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={WEEKLY_TREND}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="patients" stroke="#0ea5e9" strokeWidth={2} name="Patients" />
              <Line type="monotone" dataKey="avgWait" stroke="#f59e0b" strokeWidth={2} name="Avg Wait (min)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Staff Performance */}
        <div className="card p-6">
          <h3 className="font-semibold text-text mb-4">Staff Performance (This Month)</h3>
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
                    <td className="text-sm">{s.cases || s.total_cases}</td>
                    <td className="text-sm text-success">{s.approved || s.approved_cases}</td>
                    <td className="text-sm text-warning">{s.pending || s.pending_cases}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[80px]">
                          <div className="bg-success rounded-full h-2"
                            style={{ width: `${((s.approved || s.approved_cases || 0) / (s.cases || s.total_cases || 1) * 100)}%` }} />
                        </div>
                        <span className="text-xs text-text-secondary">
                          {((s.approved || s.approved_cases || 0) / (s.cases || s.total_cases || 1) * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
