import { STATUS_LABELS, STATUS_COLORS } from '../../lib/constants'

export default function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_COLORS[status] || 'badge-draft'}`}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}
