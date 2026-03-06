import { useState } from 'react'
import { Bell, Moon, Sun, Globe, Shield, Smartphone } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Settings() {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    appointmentReminders: true,
    reportReady: true,
    darkMode: false,
    language: 'en',
    twoFactor: false,
  })

  const toggle = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }))
    toast.success('Setting updated')
  }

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
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${settings[settingKey] ? 'left-5.5 translate-x-0' : 'left-0.5'}`}
          style={{ left: settings[settingKey] ? '22px' : '2px' }} />
      </button>
    </div>
  )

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
            <select value={settings.language} onChange={e => setSettings(p => ({...p, language: e.target.value}))}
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
