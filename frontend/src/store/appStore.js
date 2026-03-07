import { create } from 'zustand'
import { supabase } from '../lib/supabase'

export const useAppStore = create((set, get) => ({
  sidebarOpen: true,
  notifications: [],
  searchQuery: '',
  realtimeConnected: false,
  _subscriptions: [],

  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),

  setSearchQuery: (q) => set({ searchQuery: q }),

  loadNotifications: async (userId) => {
    if (!userId) return
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('patient_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)
      if (error) throw error
      set({ notifications: data || [] })
    } catch (err) {
      console.error('Failed to load notifications', err)
    }
  },

  markNotificationRead: async (id) => {
    set(s => ({
      notifications: s.notifications.map(n =>
        n.id === id ? { ...n, is_read: true } : n
      ),
    }))
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    } catch (err) {
      console.error('Failed to mark notification read', err)
    }
  },

  markAllRead: async (userId) => {
    if (!userId) return
    set(s => ({
      notifications: s.notifications.map(n => ({ ...n, is_read: true })),
    }))
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('patient_id', userId)
    } catch (err) {
      console.error('Failed to mark all notifications read', err)
    }
  },

  addNotification: (notification) => {
    set(s => ({
      notifications: [{ ...notification, id: `N${Date.now()}`, is_read: false }, ...s.notifications],
    }))
  },

  unreadCount: () => get().notifications.filter(n => !n.is_read).length,

  /**
   * Subscribe to Supabase Realtime channels for live updates.
   * Call this once after user logs in (from DoctorLayout / PatientLayout).
   */
  subscribeRealtime: (userId) => {
    const { _subscriptions } = get()
    if (_subscriptions.length > 0) return

    // Load initial notifications
    get().loadNotifications(userId)

    const subs = []

    const notifChannel = supabase
      .channel('notifications-live')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: userId ? `patient_id=eq.${userId}` : undefined,
        },
        (payload) => {
          const n = payload.new
          set(s => ({
            notifications: [n, ...s.notifications],
          }))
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
    set({ _subscriptions: [], realtimeConnected: false, notifications: [] })
  },
}))
