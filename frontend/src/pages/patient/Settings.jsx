import { useState, useEffect } from 'react'
import { Bell, Moon, Sun, Globe, Shield, Smartphone } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

const DEFAULTS = {
  emailNotifications: true,
  smsNotifications: false,
  appointmentReminders: true,
  reportReady: true,
  darkMode: false,
  language: 'en',
  twoFactor: false,
}

export default function Settings() {
  const { user } = useAuthStore()
  const [settings, setSettings] = useState(DEFAULTS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return
      try {
        const { data } = await supabase
          .from('patient_profiles')
          .select('settings')
          .eq('id', user.id)
          .single()
        if (data?.settings) {
          setSettings({ ...DEFAULTS, ...data.settings })
        }
      } catch (err) {
        console.error('Failed to load settings', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user?.id])

  const saveSetting = async (key, value) => {
    const updated = { ...settings, [key]: value }
    setSettings(updated)
    try {
      if (user?.id) {
        await supabase
          .from('patient_profiles')
          .update({ settings: updated })
          .eq('id', user.id)
      }
      toast.success('Setting updated')
    } catch (err) {
      console.error('Failed to save setting', err)
      toast.error('Failed to save setting')
    }
  }

  const toggle = (key) => saveSetting(key, !settings[key])

  const SettingRow = ({ icon: Icon, label, desc, settingKey }) => (
    <div className="flex items-center justify-between py-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-surface-alt flex items-center justify-center">
          <Icon className="w-4 h-4 text-text-secondary" />
        </div>
        <div>
          <p className="text-sm font-medium text-text">{label}</p>
          <p className="text-xs text-text-muted">{desc}</p>
        </div>
      </div>
      <button onClick={() => toggle(settingKey)}
        className={`w-11 h-6 rounded-full transition-colors relative ${settings[settingKey] ? 'bg-primary' : 'bg-gray-300'}`}>
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform`}
          style={{ left: settings[settingKey] ? '22px' : '2px' }} />
      </button>
    </div>
  )

  if (loading) {
    return <div className="card p-12 text-center text-text-secondary">Loading settings...</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your preferences and notifications</p>
        </div>
      </div>

      <div className="card divide-y divide-border">
        <div className="px-6 py-4">
          <h3 className="font-semibold text-text">Notifications</h3>
        </div>
        <div className="px-6">
          <SettingRow icon={Bell} label="Email Notifications" desc="Receive updates via email" settingKey="emailNotifications" />
          <SettingRow icon={Smartphone} label="SMS Notifications" desc="Receive updates via SMS" settingKey="smsNotifications" />
          <SettingRow icon={Bell} label="Appointment Reminders" desc="Get reminded before appointments" settingKey="appointmentReminders" />
          <SettingRow icon={Bell} label="Report Ready Alerts" desc="Notify when reports are available" settingKey="reportReady" />
        </div>
      </div>

      <div className="card divide-y divide-border">
        <div className="px-6 py-4">
          <h3 className="font-semibold text-text">Appearance & Security</h3>
        </div>
        <div className="px-6">
          <SettingRow icon={settings.darkMode ? Moon : Sun} label="Dark Mode" desc="Switch to dark theme" settingKey="darkMode" />
          <SettingRow icon={Shield} label="Two-Factor Auth" desc="Extra security for your account" settingKey="twoFactor" />
        </div>
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-alt flex items-center justify-center">
                <Globe className="w-4 h-4 text-text-secondary" />
              </div>
              <div>
                <p className="text-sm font-medium text-text">Language</p>
                <p className="text-xs text-text-muted">Choose interface language</p>
              </div>
            </div>
            <select value={settings.language}
              onChange={e => saveSetting('language', e.target.value)}
              className="input w-auto">
              <option value="en">English</option>
              <option value="ta">Tamil</option>
              <option value="hi">Hindi</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}
