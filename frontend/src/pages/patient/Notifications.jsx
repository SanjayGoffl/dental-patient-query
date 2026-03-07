import { Bell, CheckCheck, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react'
import { useAppStore } from '../../store/appStore'
import { useAuthStore } from '../../store/authStore'

const TYPE_ICON = {
  info: <Info className="w-4 h-4 text-blue-500" />,
  warning: <AlertTriangle className="w-4 h-4 text-yellow-500" />,
  success: <CheckCircle className="w-4 h-4 text-green-500" />,
  danger: <XCircle className="w-4 h-4 text-red-500" />,
  error: <XCircle className="w-4 h-4 text-red-500" />,
}

export default function Notifications() {
  const { user } = useAuthStore()
  const { notifications, markNotificationRead, markAllRead } = useAppStore()

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Bell className="w-5 h-5" /> Notifications
          </h1>
          <p className="page-subtitle">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={() => markAllRead(user?.id)} className="btn btn-secondary btn-sm">
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      <div className="card divide-y divide-border">
        {notifications.length === 0 && (
          <div className="p-12 text-center text-text-muted">
            <Bell className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No notifications yet</p>
          </div>
        )}
        {notifications.map(n => (
          <div
            key={n.id}
            onClick={() => !n.is_read && markNotificationRead(n.id)}
            className={`flex items-start gap-4 px-6 py-4 cursor-pointer hover:bg-surface-alt transition-colors ${!n.is_read ? 'bg-blue-50/50' : ''}`}
          >
            <div className="mt-0.5 shrink-0">
              {TYPE_ICON[n.type] || TYPE_ICON.info}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium text-text ${!n.is_read ? 'font-semibold' : ''}`}>{n.title}</p>
              <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{n.message}</p>
              <p className="text-[11px] text-text-muted mt-1">
                {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
              </p>
            </div>
            {!n.is_read && (
              <div className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
