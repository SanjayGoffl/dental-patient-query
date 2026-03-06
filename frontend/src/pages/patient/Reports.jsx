import { useState, useEffect } from 'react'
import { FileText, Download, Eye, Search, Calendar, RefreshCw } from 'lucide-react'
import { fileService } from '../../lib/api'
import Modal from '../../components/shared/Modal'

const MOCK_REPORTS = [
  { id: 'R001', type: 'OPG', date: '2026-02-15', doctor: 'Dr. Karthik N', status: 'ready', summary: 'Full mouth panoramic radiograph showing no significant pathology. Impacted 38 noted.' },
  { id: 'R002', type: 'RVG/IOPA', date: '2026-02-14', doctor: 'Dr. Diva Chaitava', status: 'ready', summary: 'Periapical radiograph of #46 showing deep caries approaching pulp. Radiolucency at apex.' },
  { id: 'R003', type: 'Blood Test', date: '2026-02-10', doctor: 'Lab', status: 'ready', summary: 'CBC within normal limits. Blood sugar - Fasting: 98 mg/dL. HbA1c: 5.4%' },
  { id: 'R004', type: 'CBCT', date: '2026-02-08', doctor: 'Dr. Karthik N', status: 'processing', summary: '' },
]

export default function Reports() {
  const [reports, setReports] = useState(MOCK_REPORTS)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [viewReport, setViewReport] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fileService.list('report')
      if (res.data && res.data.length > 0) {
        setReports(res.data.map(f => ({
          id: f.id,
          type: f.category || f.file_type || 'Report',
          date: (f.created_at || '').split('T')[0],
          doctor: f.uploaded_by_name || 'Doctor',
          status: 'ready',
          summary: f.description || '',
          url: f.url,
        })))
      }
    } catch (_) {
      // keep mock data
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = reports.filter(r =>
    (r.type || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.doctor || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Reports</h1>
          <p className="page-subtitle">View your investigation reports and test results</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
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
          {filtered.map(report => (
            <div key={report.id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    report.status === 'ready' ? 'bg-success/10' : 'bg-warning/10'
                  }`}>
                    <FileText className={`w-5 h-5 ${report.status === 'ready' ? 'text-success' : 'text-warning'}`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-text">{report.type}</h3>
                    <p className="text-xs text-text-secondary">{report.doctor}</p>
                  </div>
                </div>
                <span className={`badge ${report.status === 'ready' ? 'badge-completed' : 'badge-pending'}`}>
                  {report.status === 'ready' ? 'Ready' : 'Processing'}
                </span>
              </div>

              <div className="flex items-center gap-1 mt-3 text-xs text-text-muted">
                <Calendar className="w-3 h-3" /> {report.date}
              </div>

              {report.status === 'ready' && (
                <div className="flex gap-2 mt-4">
                  <button onClick={() => setViewReport(report)} className="btn btn-secondary btn-sm flex-1">
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  {report.url ? (
                    <a href={report.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm flex-1">
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                  ) : (
                    <button className="btn btn-primary btn-sm flex-1">
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-2 card p-12 text-center text-text-muted">No reports found</div>
          )}
        </div>
      )}

      {/* Report Detail Modal */}
      <Modal isOpen={!!viewReport} onClose={() => setViewReport(null)} title={`Report: ${viewReport?.type}`} size="lg">
        {viewReport && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-text-secondary">Type:</span> <span className="font-medium ml-1">{viewReport.type}</span></div>
              <div><span className="text-text-secondary">Date:</span> <span className="font-medium ml-1">{viewReport.date}</span></div>
              <div><span className="text-text-secondary">Doctor:</span> <span className="font-medium ml-1">{viewReport.doctor}</span></div>
              <div><span className="text-text-secondary">Status:</span> <span className="font-medium ml-1">{viewReport.status}</span></div>
            </div>
            {viewReport.summary && (
              <div>
                <h3 className="font-semibold text-text mb-2">Report Summary</h3>
                <div className="bg-surface-alt rounded-lg p-4 text-sm text-text-secondary leading-relaxed">
                  {viewReport.summary}
                </div>
              </div>
            )}
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-700">
                Want AI analysis of this report? Go to <span className="font-medium">AI Assistant</span> for detailed explanation.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
