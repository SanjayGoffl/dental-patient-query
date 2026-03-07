import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '../lib/supabase'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email, password, role) => {
        set({ isLoading: true })
        try {
          const LEGACY_PATIENT_EMAILS = ['patient@example.com']

          // If patient role, use Supabase Auth
          if (role === 'patient') {
            const { data, error } = await supabase.auth.signInWithPassword({
              email,
              password,
            })
            if (error) throw error

            // Keep demo account from inheriting previous seeded data.
            // Any new patient account sees only its own fresh records.
            if (LEGACY_PATIENT_EMAILS.includes((data.user.email || '').toLowerCase())) {
              await supabase.auth.signOut()
              set({ isLoading: false })
              throw new Error('Please use a newly registered patient account to start from zero data.')
            }

            const { data: profile } = await supabase.from('patient_profiles').select('*').eq('id', data.user.id).single()
            
            const user = {
              id: data.user.id,
              email: data.user.email,
              role: 'patient',
              name: profile?.name || 'Patient',
              ...profile,
            }
            set({ user, isAuthenticated: true, isLoading: false })
            return user
          }

          // Non-patient roles: use Supabase Auth, then verify role from profiles table
          const { data, error } = await supabase.auth.signInWithPassword({ email, password })
          if (error) throw error

          // Read the actual role from the profiles table (set during account creation)
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, name, department')
            .eq('id', data.user.id)
            .single()

          // Use profile role if available; fall back to the caller-provided role
          const resolvedRole = profile?.role || role

          const user = {
            id: data.user.id,
            email: data.user.email,
            role: resolvedRole,
            name: profile?.name || data.user.user_metadata?.name || email.split('@')[0],
            department: profile?.department || null,
          }
          set({ user, isAuthenticated: true, isLoading: false })
          return user
        } catch (err) {
          set({ isLoading: false })
          throw err
        }
      },

      loginAsPatient: async (email, password) => {
        const { login } = get()
        return login(email, password, 'patient')
      },

      register: async (dataConfig) => {
        set({ isLoading: true })
        try {
          const { email, password, firstName, lastName, phone, dob, gender } = dataConfig
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
          })
          if (error) throw error
          
          if (data?.user) {
            // Check if profile exists; insert if not
            const name = `${firstName || ''} ${lastName || ''}`.trim()
            await supabase.from('patient_profiles').upsert({
              id: data.user.id,
              email,
              name,
              phone,
              dob: dob || null,
              gender,
            })
            
            const user = {
              id: data.user.id,
              email: data.user.email,
              role: 'patient',
              name,
              phone,
              dob,
              gender,
            }
            set({ user, isAuthenticated: true, isLoading: false })
            return user
          }
        } catch (err) {
          set({ isLoading: false })
          throw err
        }
      },

      switchRole: (role) => {
        const current = get().user
        if (current) {
          set({ user: { ...current, role } })
        }
      },

      logout: async () => {
        await supabase.auth.signOut()
        set({ user: null, isAuthenticated: false })
        localStorage.removeItem('token')
      },

      updateProfile: async (updates) => {
        const current = get().user
        if (!current) return
        try {
          if (current.role === 'patient') {
            const { error } = await supabase.from('patient_profiles').update(updates).eq('id', current.id)
            if (error) throw error
          }
          set({ user: { ...current, ...updates } })
        } catch (err) {
          console.error("Profile update error", err)
        }
      },
    }),
    { name: 'dental-auth' }
  )
)
