import { useState, useEffect } from 'react'
import { Pill, RefreshCw, Calendar, User, ChevronDown, ChevronUp } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

export default function Prescriptions() {
  const { user } = useAuthStore()
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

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

      if (!patRecord?.id) {
        setPrescriptions([])
        setLoading(false)
        return
      }

      // Fetch case_sheets of type 'prescription' for this patient
      const { data: sheets, error } = await supabase
        .from('case_sheets')
        .select('*')
        .eq('patient_id', patRecord.id)
        .eq('sheet_type', 'prescription')
        .order('created_at', { ascending: false })

      if (error) throw error
      setPrescriptions(sheets || [])
    } catch (err) {
      console.error('Prescription load error:', err)
      setPrescriptions([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [user])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Prescriptions</h1>
          <p className="page-subtitle">Medications prescribed by your doctor</p>
        </div>
        <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && (
        <div className="card p-8 text-center text-text-secondary">Loading prescriptions...</div>
      )}

      {!loading && prescriptions.length === 0 && (
        <div className="card p-12 text-center">
          <Pill className="w-12 h-12 text-text-muted mx-auto mb-3" />
          <p className="text-text-secondary font-medium">No prescriptions yet</p>
          <p className="text-sm text-text-muted mt-1">
            Prescriptions from your doctor will appear here after your consultation.
          </p>
        </div>
      )}

      {!loading && prescriptions.length > 0 && (
        <div className="space-y-4">
          {prescriptions.map((sheet) => {
            const drugs = sheet.data?.drugs || []
            const notes = sheet.data?.notes || ''
            const isOpen = expanded === sheet.id

            return (
              <div key={sheet.id} className="card overflow-hidden">
                <div
                  className="p-5 cursor-pointer hover:bg-surface-alt transition-colors"
                  onClick={() => setExpanded(isOpen ? null : sheet.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Pill className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-text text-sm">
                          Prescription — {drugs.length} medication{drugs.length !== 1 ? 's' : ''}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {(sheet.created_at || '').split('T')[0]}
                          </span>
                          {sheet.submitted_by && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              Dr. {sheet.submitted_by}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="badge badge-completed">Active</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-text-muted" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-text-muted" />
                      )}
                    </div>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-border p-5 space-y-4">
                    {drugs.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-xs text-text-muted border-b border-border">
                              <th className="text-left py-2 pr-4">#</th>
                              <th className="text-left py-2 pr-4">Drug</th>
                              <th className="text-left py-2 pr-4">Dosage</th>
                              <th className="text-left py-2 pr-4">Route</th>
                              <th className="text-left py-2 pr-4">Frequency</th>
                              <th className="text-left py-2 pr-4">Duration</th>
                              <th className="text-left py-2">Instructions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {drugs.map((drug, idx) => (
                              <tr key={drug.id || idx} className="text-text">
                                <td className="py-2.5 pr-4 text-text-muted">{idx + 1}</td>
                                <td className="py-2.5 pr-4 font-medium">{drug.name}</td>
                                <td className="py-2.5 pr-4">{drug.dosage || '—'}</td>
                                <td className="py-2.5 pr-4">{drug.route || '—'}</td>
                                <td className="py-2.5 pr-4">
                                  <span className="badge badge-review">{drug.frequency}</span>
                                </td>
                                <td className="py-2.5 pr-4">{drug.duration || '—'}</td>
                                <td className="py-2.5 text-text-secondary">{drug.instructions || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-sm text-text-muted">No medications listed.</p>
                    )}

                    {notes && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                        <p className="text-xs font-medium text-amber-700 mb-1">Doctor's Notes</p>
                        <p className="text-sm text-amber-900">{notes}</p>
                      </div>
                    )}

                    <div className="bg-blue-50 rounded-lg p-3">
                      <p className="text-xs text-blue-700">
                        Take medications as directed. Contact your doctor if you experience side effects or have any concerns.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
