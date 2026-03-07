import DentalChart from '../../components/dental/DentalChart'
import { Info } from 'lucide-react'

export default function DentalChartPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Dental Chart</h1>
          <p className="page-subtitle">Visual overview of your dental health status</p>
        </div>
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

      <div className="card p-6">
        <DentalChart
          chartData={{}}
          readOnly={true}
          onToothClick={() => {}}
        />
        <p className="text-xs text-text-muted text-center mt-4">
          No conditions recorded yet. Your chart will be updated after your first clinical examination.
        </p>
      </div>
    </div>
  )
}
