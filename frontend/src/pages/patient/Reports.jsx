import { useState, useEffect } from 'react'
import { FileText, Download, Eye, Search, Calendar, RefreshCw, HeartPulse, ScanSearch } from 'lucide-react'
import Modal from '../../components/shared/Modal'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

export default function Reports() {
  const { user } = useAuthStore()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all') // all | vitals | radiology | other
  const [viewReport, setViewReport] = useState(null)

  const load = async () => {
    if (!user) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('patient_reports')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setReports(data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user])

  const filtered = reports.filter(r => {
    const matchesFilter = filter === 'all' || (r.category || 'other') === filter
    const term = search.toLowerCase()
    const matchesSearch = !term ||
      (r.file_name || '').toLowerCase().includes(term) ||
      (r.category || '').toLowerCase().includes(term) ||
      (r.notes || '').toLowerCase().includes(term)
    return matchesFilter && matchesSearch
  })

  const getCategoryIcon = (category) => {
    if (category === 'vitals') return HeartPulse
    if (category === 'radiology') return ScanSearch
    return FileText
  }

  const getCategoryColor = (category) => {
    if (category === 'vitals') return { bg: 'bg-rose-100', text: 'text-rose-600' }
    if (category === 'radiology') return { bg: 'bg-blue-100', text: 'text-blue-600' }
    return { bg: 'bg-success/10', text: 'text-success' }
  }

  const getCategoryLabel = (category) => {
    if (category === 'vitals') return 'Vitals'
    if (category === 'radiology') return 'Radiology'
    return 'Report'
  }

  const counts = {
    all: reports.length,
    vitals: reports.filter(r => r.category === 'vitals').length,
    radiology: reports.filter(r => r.category === 'radiology').length,
    other: reports.filter(r => !['vitals', 'radiology'].includes(r.category)).length,
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Reports</h1>
          <p className="page-subtitle">View your vitals, radiology reports and test results</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: 'all', label: 'All' },
          { key: 'vitals', label: 'Vitals' },
          { key: 'radiology', label: 'Radiology' },
          { key: 'other', label: 'Other' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === tab.key
                ? 'bg-primary text-white'
                : 'bg-white border border-border text-text-secondary hover:text-text'
            }`}
          >
            {tab.label}
            <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
              filter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-text-muted'
            }`}>
              {counts[tab.key]}
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search reports..."
          className="input pl-9" />
      </div>

      {loading && <div className="card p-8 text-center text-text-secondary">Loading reports...</div>}

      {/* Reports Grid */}
      {!loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map(report => {
            const Icon = getCategoryIcon(report.category)
            const colors = getCategoryColor(report.category)
            const isVitals = report.category === 'vitals'
            return (
              <div key={report.id} className="card p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors.bg}`}>
                      <Icon className={`w-5 h-5 ${colors.text}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-text text-sm">{report.file_name || 'Report'}</h3>
                      <p className="text-xs text-text-secondary capitalize">{getCategoryLabel(report.category)}</p>
                    </div>
                  </div>
                  <span className="badge badge-completed">Ready</span>
                </div>

                <div className="flex items-center gap-1 mt-3 text-xs text-text-muted">
                  <Calendar className="w-3 h-3" />
                  {(report.created_at || '').split('T')[0]}
                </div>

                {/* Vitals summary or file info */}
                {report.notes && (
                  <p className="text-xs text-text-secondary mt-2 leading-relaxed">{report.notes}</p>
                )}

                <div className="flex gap-2 mt-4">
                  <button onClick={() => setViewReport(report)} className="btn btn-secondary btn-sm flex-1">
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  {!isVitals && report.file_url && (
                    <a href={report.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm flex-1">
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                  )}
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div className="col-span-2 card p-12 text-center text-text-muted">
              {filter === 'vitals'
                ? 'No vital signs recorded yet. Visit the clinic to get your vitals measured.'
                : filter === 'radiology'
                ? 'No radiology reports yet. Reports will appear here after imaging is completed.'
                : 'No reports found'}
            </div>
          )}
        </div>
      )}

      {/* Report Detail Modal */}
      <Modal open={!!viewReport} onClose={() => setViewReport(null)}
        title={viewReport?.file_name || 'Report Detail'} size="lg">
        {viewReport && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-text-secondary">Category:</span>
                <span className="font-medium ml-1 capitalize">{getCategoryLabel(viewReport.category)}</span>
              </div>
              <div><span className="text-text-secondary">Date:</span>
                <span className="font-medium ml-1">{(viewReport.created_at || '').split('T')[0]}</span>
              </div>
            </div>
            {viewReport.notes && (
              <div>
                <h3 className="font-semibold text-text mb-2">
                  {viewReport.category === 'vitals' ? 'Vital Measurements' : 'Report Details'}
                </h3>
                <div className="bg-surface-alt rounded-lg p-4 text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                  {viewReport.notes}
                </div>
              </div>
            )}
            {viewReport.file_url && (
              <div className="flex gap-2">
                <a href={viewReport.file_url} target="_blank" rel="noopener noreferrer"
                  className="btn btn-primary btn-sm">
                  <Download className="w-3.5 h-3.5" /> Download Report
                </a>
              </div>
            )}
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-700">
                Want AI analysis of this report? Go to <span className="font-medium">AI Assistant</span> for a detailed explanation.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
