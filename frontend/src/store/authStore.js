import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MOCK_USERS } from '../lib/mockData'
import { authService } from '../lib/api'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email, password, role) => {
        set({ isLoading: true })
        try {
          // Try real API first
          const result = await authService.login(email, password, role)
          const user = result.user
          localStorage.setItem('token', result.access_token)
          set({ user, isAuthenticated: true, isLoading: false })
          return user
        } catch (err) {
          // Fallback to mock data for demo
          console.warn('Backend login failed, using mock:', err.message)
          await new Promise(r => setTimeout(r, 500))
          const user = MOCK_USERS[role] || MOCK_USERS.junior_resident
          set({ user, isAuthenticated: true, isLoading: false })
          return user
        }
      },

      loginAsPatient: async (email, password) => {
        set({ isLoading: true })
        try {
          const result = await authService.login(email, password, 'patient')
          const user = result.user
          localStorage.setItem('token', result.access_token)
          set({ user, isAuthenticated: true, isLoading: false })
          return user
        } catch (err) {
          console.warn('Backend login failed, using mock:', err.message)
          await new Promise(r => setTimeout(r, 500))
          const user = MOCK_USERS.patient
          set({ user, isAuthenticated: true, isLoading: false })
          return user
        }
      },

      register: async (data) => {
        set({ isLoading: true })
        try {
          const result = await authService.register(data)
          if (result.access_token) {
            localStorage.setItem('token', result.access_token)
          }
          set({ user: result.user, isAuthenticated: true, isLoading: false })
          return result.user
        } catch (err) {
          console.warn('Backend register failed, using mock:', err.message)
          await new Promise(r => setTimeout(r, 500))
          const user = { ...MOCK_USERS.patient, name: data.name, email: data.email }
          set({ user, isAuthenticated: true, isLoading: false })
          return user
        }
      },

      switchRole: (role) => {
        const user = MOCK_USERS[role]
        if (user) set({ user })
      },

      logout: async () => {
        try {
          await authService.logout()
        } catch (err) {
          // Ignore backend logout errors
        }
        set({ user: null, isAuthenticated: false })
        localStorage.removeItem('token')
      },

      updateProfile: async (updates) => {
        const current = get().user
        if (!current) return
        try {
          const updated = await authService.updateProfile(updates)
          set({ user: { ...current, ...updated } })
        } catch (err) {
          // Fallback: update locally
          set({ user: { ...current, ...updates } })
        }
      },
    }),
    { name: 'dental-auth' }
  )
)
