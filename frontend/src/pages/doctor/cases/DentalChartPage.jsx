import { useState, useEffect } from 'react'
import DentalChart from '../../../components/dental/DentalChart'
import { Save, ScanLine } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import toast from 'react-hot-toast'

export default function DentalChartPage() {
  const [patients, setPatients] = useState([])
  const [selectedPatient, setSelectedPatient] = useState('')
  const [chartData, setChartData] = useState({})
  const [notes, setNotes] = useState('')
  const [chartId, setChartId] = useState(null)

  useEffect(() => {
    supabase.from('patients').select('id, name, uhid').order('name').then(({ data }) => {
      setPatients(data || [])
    })
  }, [])

  useEffect(() => {
    if (!selectedPatient) { setChartData({}); setNotes(''); setChartId(null); return }
    supabase.from('dental_charts').select('*').eq('patient_id', selectedPatient).single().then(({ data }) => {
      if (data) {
        setChartData(data.chart_data || {})
        setNotes(data.notes || '')
        setChartId(data.id)
      } else {
        setChartData({})
        setNotes('')
        setChartId(null)
      }
    })
  }, [selectedPatient])

  const handleToothClick = (toothNumber, condition) => {
    setChartData(prev => ({ ...prev, [toothNumber]: condition }))
  }

  const handleSave = async () => {
    if (!selectedPatient) { toast.error('Select a patient'); return }
    if (chartId) {
      const { error } = await supabase.from('dental_charts').update({ chart_data: chartData, notes, updated_at: new Date().toISOString() }).eq('id', chartId)
      if (error) toast.error('Failed to save')
      else toast.success('Dental chart updated successfully')
    } else {
      const { data, error } = await supabase.from('dental_charts').insert({ patient_id: selectedPatient, chart_data: chartData, notes }).select().single()
      if (error) toast.error('Failed to save')
      else { setChartId(data.id); toast.success('Dental chart saved successfully') }
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><ScanLine className="w-6 h-6" /> Dental Chart</h1>
          <p className="page-subtitle">Interactive dental charting with FDI notation</p>
        </div>
        <button onClick={handleSave} className="btn btn-primary">
          <Save className="w-4 h-4" /> Save Chart
        </button>
      </div>

      <div className="card p-5">
        <label className="label">Select Patient</label>
        <select value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)} className="input max-w-md">
          <option value="">Choose patient...</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
        </select>
        {patients.length === 0 && <p className="text-xs text-text-muted mt-1">No patients registered yet</p>}
      </div>

      <div className="card p-6">
        <DentalChart
          chartData={chartData}
          readOnly={false}
          onToothClick={handleToothClick}
        />
      </div>

      <div className="form-section">
        <h3 className="form-section-title">Chart Notes</h3>
        <textarea value={notes} onChange={e => setNotes(e.target.value)}
          className="input min-h-[80px]" placeholder="Additional dental chart observations..." />
      </div>
    </div>
  )
}
