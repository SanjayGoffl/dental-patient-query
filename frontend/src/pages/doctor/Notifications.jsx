import { useState, useEffect } from 'react'
import { Bell, Check, CheckCheck, Trash2, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

export default function Notifications() {
  const { user } = useAuthStore()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await supabase
        .from('staff_notifications')
        .select('*')
        .order('created_at', { ascending: false })
      setNotifications(data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'all' ? notifications :
    filter === 'unread' ? notifications.filter(n => !n.is_read) :
    notifications.filter(n => n.type === filter)

  const markRead = async (id) => {
    await supabase.from('staff_notifications').update({ is_read: true }).eq('id', id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  const markAllRead = async () => {
    await supabase.from('staff_notifications').update({ is_read: true }).eq('is_read', false)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const deleteNotif = async (id) => {
    await supabase.from('staff_notifications').delete().eq('id', id)
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const typeIcon = (type) => {
    const map = { info: 'bg-info/10 text-info', warning: 'bg-warning/10 text-warning', success: 'bg-success/10 text-success', danger: 'bg-danger/10 text-danger' }
    return map[type] || map.info
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><Bell className="w-6 h-6" /> Notifications</h1>
          <p className="page-subtitle">{unreadCount} unread notification(s)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="btn btn-secondary btn-sm">
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'unread', 'info', 'warning', 'success', 'danger'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f ? 'bg-primary text-white' : 'bg-white border border-border text-text-secondary hover:bg-gray-50'
            }`}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading && <div className="card p-8 text-center text-text-secondary">Loading notifications...</div>}

      {/* Notifications List */}
      {!loading && (
        <div className="space-y-2">
          {filtered.map(n => (
            <div key={n.id} className={`card p-4 flex items-start gap-3 transition-colors ${!n.is_read ? 'border-l-4 border-primary bg-primary/5' : ''}`}>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${typeIcon(n.type)}`}>
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm ${!n.is_read ? 'font-semibold text-text' : 'text-text'}`}>{n.title}</p>
                    <p className="text-xs text-text-secondary mt-0.5">{n.message}</p>
                  </div>
                  <span className="text-[10px] text-text-muted shrink-0 ml-2">{n.created_at?.replace('T', ' ').slice(0, 16)}</span>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                {!n.is_read && (
                  <button onClick={() => markRead(n.id)} className="p-1.5 hover:bg-gray-100 rounded" title="Mark read">
                    <Check className="w-3.5 h-3.5 text-text-muted" />
                  </button>
                )}
                <button onClick={() => deleteNotif(n.id)} className="p-1.5 hover:bg-red-50 rounded" title="Delete">
                  <Trash2 className="w-3.5 h-3.5 text-text-muted hover:text-danger" />
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="card p-12 text-center">
              <Bell className="w-12 h-12 text-text-muted mx-auto mb-3" />
              <p className="text-text-secondary">No notifications</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
