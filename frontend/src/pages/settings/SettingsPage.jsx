import { useState, useEffect } from 'react'
import { MdPerson, MdNotifications, MdLock, MdSave } from 'react-icons/md'
import { settingsAPI, authAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/common/PageHeader'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { getInitials } from '../../utils/helpers'
import toast from 'react-hot-toast'

const TIMEZONES = ['UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Dubai', 'Asia/Lagos', 'Asia/Accra', 'Africa/Lagos', 'Africa/Nairobi', 'Africa/Johannesburg', 'Asia/Kolkata', 'Asia/Shanghai', 'Asia/Tokyo', 'Australia/Sydney']

export default function SettingsPage() {
  const { user, updateUser } = useAuth()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('profile')

  const [profile, setProfile] = useState({ full_name: '', time_zone: 'UTC', preferred_study_hours: 8, theme: 'light', profile_picture: '' })
  const [notifSettings, setNotifSettings] = useState({
    notify_session_reminder: true, notify_exam_reminder: true,
    notify_goal_deadline: true, notify_missed_session: true,
    reminder_minutes_before: 30, weekly_study_target_hours: 20,
  })
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingNotif, setSavingNotif] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true)
      try {
        const { data } = await settingsAPI.get()
        const s = data.data
        setProfile({ full_name: s.full_name || '', time_zone: s.time_zone || 'UTC', preferred_study_hours: s.preferred_study_hours || 8, theme: s.theme || 'light', profile_picture: s.profile_picture || '' })
        setNotifSettings({
          notify_session_reminder: s.notify_session_reminder ?? true,
          notify_exam_reminder: s.notify_exam_reminder ?? true,
          notify_goal_deadline: s.notify_goal_deadline ?? true,
          notify_missed_session: s.notify_missed_session ?? true,
          reminder_minutes_before: s.reminder_minutes_before ?? 30,
          weekly_study_target_hours: s.weekly_study_target_hours ?? 20,
        })
      } catch { toast.error('Failed to load settings.') }
      finally { setLoading(false) }
    }
    fetchSettings()
  }, [])

  const handleSaveProfile = async (e) => {
    e.preventDefault(); setSavingProfile(true)
    try {
      const { data } = await settingsAPI.updateProfile(profile)
      updateUser(data.data)
      toast.success('Profile updated.')
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update profile.') }
    finally { setSavingProfile(false) }
  }

  const handleSaveNotif = async (e) => {
    e.preventDefault(); setSavingNotif(true)
    try {
      await settingsAPI.updateNotifications(notifSettings)
      toast.success('Notification settings saved.')
    } catch { toast.error('Failed to save settings.') }
    finally { setSavingNotif(false) }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (passwords.new_password !== passwords.confirm) return toast.error('Passwords do not match.')
    setSavingPwd(true)
    try {
      await authAPI.changePassword({ current_password: passwords.current_password, new_password: passwords.new_password })
      toast.success('Password changed successfully.')
      setPasswords({ current_password: '', new_password: '', confirm: '' })
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to change password.') }
    finally { setSavingPwd(false) }
  }

  if (loading) return <LoadingSpinner />

  const tabs = [
    { id: 'profile', label: 'Profile', icon: MdPerson },
    { id: 'notifications', label: 'Notifications', icon: MdNotifications },
    { id: 'security', label: 'Security', icon: MdLock },
  ]

  return (
    <div>
      <PageHeader title="Settings" description="Manage your account preferences." />

      <div className="flex gap-6 flex-col lg:flex-row">
        {/* Tabs */}
        <div className="lg:w-48 flex-shrink-0">
          <div className="card p-2 flex lg:flex-col gap-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all w-full text-left ${activeTab === id ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'}`}>
                <Icon className="text-lg flex-shrink-0" /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          {activeTab === 'profile' && (
            <div className="card p-6">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-6">Profile Information</h2>
              {/* Avatar */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center overflow-hidden">
                  {profile.profile_picture
                    ? <img src={profile.profile_picture} alt="" className="w-full h-full object-cover" />
                    : <span className="text-xl font-bold text-primary-700 dark:text-primary-300">{getInitials(profile.full_name || user?.full_name)}</span>
                  }
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.full_name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{user?.email}</p>
                </div>
              </div>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                    <input value={profile.full_name} onChange={e => setProfile({...profile, full_name: e.target.value})} className="input-field" required />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Profile Picture URL</label>
                    <input value={profile.profile_picture} onChange={e => setProfile({...profile, profile_picture: e.target.value})} className="input-field" placeholder="https://..." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time Zone</label>
                    <select value={profile.time_zone} onChange={e => setProfile({...profile, time_zone: e.target.value})} className="input-field">
                      {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Daily Study Hours Goal</label>
                    <input type="number" min="1" max="24" value={profile.preferred_study_hours} onChange={e => setProfile({...profile, preferred_study_hours: parseInt(e.target.value)})} className="input-field" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Theme</label>
                    <select value={profile.theme} onChange={e => setProfile({...profile, theme: e.target.value})} className="input-field">
                      <option value="light">Light</option>
                      <option value="dark">Dark</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={savingProfile} className="btn-primary">
                    <MdSave /> {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card p-6">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-6">Notification Preferences</h2>
              <form onSubmit={handleSaveNotif} className="space-y-5">
                {[
                  { key: 'notify_session_reminder', label: 'Study session reminders', desc: 'Get notified before scheduled study sessions' },
                  { key: 'notify_exam_reminder', label: 'Exam reminders', desc: 'Get notified about upcoming exams' },
                  { key: 'notify_goal_deadline', label: 'Goal deadlines', desc: 'Get notified when study goals are approaching deadline' },
                  { key: 'notify_missed_session', label: 'Missed sessions', desc: 'Get notified about sessions you missed' },
                ].map(({ key, label, desc }) => (
                  <div key={key} className="flex items-start justify-between gap-4 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{label}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                      <input type="checkbox" className="sr-only peer" checked={notifSettings[key]}
                        onChange={e => setNotifSettings({...notifSettings, [key]: e.target.checked})} />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600" />
                    </label>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reminder (minutes before)</label>
                    <input type="number" min="5" max="120" value={notifSettings.reminder_minutes_before}
                      onChange={e => setNotifSettings({...notifSettings, reminder_minutes_before: parseInt(e.target.value)})} className="input-field" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Weekly Study Target (hours)</label>
                    <input type="number" min="0" max="168" step="0.5" value={notifSettings.weekly_study_target_hours}
                      onChange={e => setNotifSettings({...notifSettings, weekly_study_target_hours: parseFloat(e.target.value)})} className="input-field" />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={savingNotif} className="btn-primary">
                    <MdSave /> {savingNotif ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="card p-6">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-6">Change Password</h2>
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-sm">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Password</label>
                  <input type="password" value={passwords.current_password}
                    onChange={e => setPasswords({...passwords, current_password: e.target.value})} className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Password</label>
                  <input type="password" value={passwords.new_password}
                    onChange={e => setPasswords({...passwords, new_password: e.target.value})} className="input-field" required minLength={8} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Confirm New Password</label>
                  <input type="password" value={passwords.confirm}
                    onChange={e => setPasswords({...passwords, confirm: e.target.value})} className="input-field" required />
                </div>
                <div className="flex justify-start pt-2">
                  <button type="submit" disabled={savingPwd} className="btn-primary">
                    <MdLock /> {savingPwd ? 'Changing...' : 'Change Password'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
