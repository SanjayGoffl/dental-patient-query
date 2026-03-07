import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://xkedbikepwufhvfxzgpk.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhrZWRiaWtlcHd1Zmh2Znh6Z3BrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4MDc2NTIsImV4cCI6MjA4ODM4MzY1Mn0.73_WvVQipsVAPoZeMvirI3KBdfswR_kNEg8cqZgLSqg'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
