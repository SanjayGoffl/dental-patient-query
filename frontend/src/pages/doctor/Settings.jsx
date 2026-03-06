import { useState } from 'react'
import { Settings as SettingsIcon, Bell, Moon, Sun, Shield, User, Palette } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function Settings() {
  const { user } = useAuthStore()
  const [settings, setSettings] = useState({
    emailNotifications: true,
    desktopNotifications: true,
    soundAlerts: true,
    darkMode: false,
    compactView: false,
    autoSaveDrafts: true,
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
        <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
          style={{ left: settings[settingKey] ? '22px' : '2px' }} />
      </button>
    </div>
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2"><SettingsIcon className="w-6 h-6" /> Settings</h1>
          <p className="page-subtitle">Manage your preferences</p>
        </div>
      </div>

      {/* Profile */}
      <div className="card p-6">
        <h3 className="font-semibold text-text mb-4 flex items-center gap-2"><User className="w-4 h-4" /> Profile</h3>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary">
            {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'DC'}
          </div>
          <div>
            <h4 className="font-semibold text-text">{user?.name || 'Doctor'}</h4>
            <p className="text-sm text-text-secondary">{user?.email}</p>
            <p className="text-xs text-text-muted">{user?.department}</p>
          </div>
        </div>
      </div>

      <div className="card divide-y divide-border">
        <div className="px-6 py-4">
          <h3 className="font-semibold text-text">Notifications</h3>
        </div>
        <div className="px-6">
          <SettingRow icon={Bell} label="Email Notifications" desc="Receive email alerts for approvals and updates" settingKey="emailNotifications" />
          <SettingRow icon={Bell} label="Desktop Notifications" desc="Browser push notifications" settingKey="desktopNotifications" />
          <SettingRow icon={Bell} label="Sound Alerts" desc="Play sound for new notifications" settingKey="soundAlerts" />
        </div>
      </div>

      <div className="card divide-y divide-border">
        <div className="px-6 py-4">
          <h3 className="font-semibold text-text">Appearance & Workflow</h3>
        </div>
        <div className="px-6">
          <SettingRow icon={settings.darkMode ? Moon : Sun} label="Dark Mode" desc="Switch to dark theme" settingKey="darkMode" />
          <SettingRow icon={Palette} label="Compact View" desc="Show more data in less space" settingKey="compactView" />
          <SettingRow icon={Shield} label="Auto-Save Drafts" desc="Automatically save case drafts every 30 seconds" settingKey="autoSaveDrafts" />
        </div>
      </div>
    </div>
  )
}
