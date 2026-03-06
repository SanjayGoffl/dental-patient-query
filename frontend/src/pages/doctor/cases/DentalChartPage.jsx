import { useState } from 'react'
import DentalChart from '../../../components/dental/DentalChart'
import { MOCK_DENTAL_CHART, MOCK_PATIENTS } from '../../../lib/mockData'
import { Save, ScanLine } from 'lucide-react'
import toast from 'react-hot-toast'

export default function DentalChartPage() {
  const [selectedPatient, setSelectedPatient] = useState('P001')
  const [chartData, setChartData] = useState({ ...MOCK_DENTAL_CHART })
  const [notes, setNotes] = useState('')

  const handleToothClick = (toothNumber, condition) => {
    setChartData(prev => ({ ...prev, [toothNumber]: condition }))
  }

  const handleSave = () => {
    toast.success('Dental chart updated successfully')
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
          {MOCK_PATIENTS.map(p => <option key={p.id} value={p.id}>{p.name} ({p.uhid})</option>)}
        </select>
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
