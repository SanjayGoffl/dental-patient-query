import { create } from 'zustand'
import { MOCK_NOTIFICATIONS } from '../lib/mockData'
import { supabase } from '../lib/supabase'

export const useAppStore = create((set, get) => ({
  sidebarOpen: true,
  notifications: MOCK_NOTIFICATIONS,
  searchQuery: '',
  realtimeConnected: false,
  _subscriptions: [],

  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),

  setSearchQuery: (q) => set({ searchQuery: q }),

  markNotificationRead: (id) => {
    set(s => ({
      notifications: s.notifications.map(n =>
        n.id === id ? { ...n, read: true } : n
      ),
    }))
  },

  addNotification: (notification) => {
    set(s => ({
      notifications: [{ ...notification, id: `N${Date.now()}`, read: false }, ...s.notifications],
    }))
  },

  unreadCount: () => get().notifications.filter(n => !n.read).length,

  /**
   * Subscribe to Supabase Realtime channels for live updates.
   * Call this once after user logs in (from DoctorLayout / PatientLayout).
   */
  subscribeRealtime: (userId) => {
    const { _subscriptions } = get()
    // Avoid duplicate subscriptions
    if (_subscriptions.length > 0) return

    const subs = []

    // 1. Notifications channel
    const notifChannel = supabase
      .channel('notifications-live')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: userId ? `user_id=eq.${userId}` : undefined,
        },
        (payload) => {
          const n = payload.new
          get().addNotification({
            id: n.id,
            title: n.title,
            message: n.message || n.body,
            type: n.type || 'info',
            time: new Date(n.created_at).toLocaleTimeString(),
            read: false,
          })
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          set({ realtimeConnected: true })
        }
      })

    subs.push(notifChannel)
    set({ _subscriptions: subs })
  },

  /**
   * Unsubscribe all Realtime channels (call on logout).
   */
  unsubscribeRealtime: async () => {
    const { _subscriptions } = get()
    for (const sub of _subscriptions) {
      await supabase.removeChannel(sub)
    }
    set({ _subscriptions: [], realtimeConnected: false })
  },
}))
