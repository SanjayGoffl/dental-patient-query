import { useState, useEffect } from 'react'
import DentalChart from '../../components/dental/DentalChart'
import { Info, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

export default function DentalChartPage() {
  const { user } = useAuthStore()
  const [chartData, setChartData] = useState({})
  const [chartNotes, setChartNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [hasChart, setHasChart] = useState(false)

  const load = async () => {
    if (!user) return
    setLoading(true)
    try {
      // Find the staff-side patient record via email
      const { data: patRecord } = await supabase
        .from('patients')
        .select('id')
        .eq('email', user.email)
        .single()

      if (patRecord?.id) {
        const { data: chart } = await supabase
          .from('dental_charts')
          .select('chart_data, notes')
          .eq('patient_id', patRecord.id)
          .single()

        if (chart) {
          setChartData(chart.chart_data || {})
          setChartNotes(chart.notes || '')
          setHasChart(true)
        } else {
          setChartData({})
          setChartNotes('')
          setHasChart(false)
        }
      } else {
        setHasChart(false)
      }
    } catch {
      setHasChart(false)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Dental Chart</h1>
          <p className="page-subtitle">Visual overview of your dental health status</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-blue-800 font-medium">Read-Only View</p>
          <p className="text-xs text-blue-600 mt-0.5">
            This chart shows your current dental status as recorded by your doctor.
            Click on any tooth to see details. Chart is updated by clinical staff after each visit.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-text-secondary">Loading your dental chart...</div>
      ) : (
        <div className="card p-6">
          <DentalChart
            chartData={chartData}
            readOnly={true}
            onToothClick={() => {}}
          />
          {chartNotes && (
            <div className="mt-4 p-3 bg-surface-alt rounded-lg">
              <p className="text-xs font-medium text-text-secondary mb-1">Doctor's Notes</p>
              <p className="text-sm text-text">{chartNotes}</p>
            </div>
          )}
          {!hasChart && (
            <p className="text-xs text-text-muted text-center mt-4">
              No chart recorded yet. Your chart will be updated after your first clinical examination.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
