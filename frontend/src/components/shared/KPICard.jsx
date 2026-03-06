export default function KPICard({ icon: Icon, label, value, trend, color = 'text-primary' }) {
  return (
    <div className="kpi-card hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className={`p-2 rounded-lg bg-opacity-10 ${color === 'text-primary' ? 'bg-sky-100' : color === 'text-success' ? 'bg-green-100' : color === 'text-warning' ? 'bg-amber-100' : color === 'text-danger' ? 'bg-red-100' : 'bg-purple-100'}`}>
          {Icon && <Icon className={`w-5 h-5 ${color}`} />}
        </div>
        {trend && (
          <span className={`text-xs font-medium ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend > 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-label">{label}</div>
    </div>
  )
}
