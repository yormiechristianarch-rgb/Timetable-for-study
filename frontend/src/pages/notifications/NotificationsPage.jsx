import { useState, useEffect } from 'react'
import { MdNotifications, MdDelete, MdDoneAll, MdRefresh } from 'react-icons/md'
import { notificationAPI } from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { timeAgo } from '../../utils/helpers'
import toast from 'react-hot-toast'

const TYPE_ICONS = {
  session_reminder: '📚',
  exam_reminder: '📝',
  goal_deadline: '🎯',
  session_missed: '⚠️',
  general: '🔔',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showUnreadOnly, setShowUnreadOnly] = useState(false)

  useEffect(() => { fetchNotifications() }, [showUnreadOnly])

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const { data } = await notificationAPI.getAll(showUnreadOnly ? { unread_only: true } : {})
      setNotifications(data.data)
      setUnreadCount(data.unread_count)
    } catch { toast.error('Failed to load notifications.') }
    finally { setLoading(false) }
  }

  const handleGenerate = async () => {
    try {
      const { data } = await notificationAPI.generateReminders()
      toast.success(`Generated ${data.generated} new reminder${data.generated !== 1 ? 's' : ''}.`)
      fetchNotifications()
    } catch { toast.error('Failed to generate reminders.') }
  }

  const handleMarkRead = async (id) => {
    try {
      await notificationAPI.markRead(id)
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch {}
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead()
      setNotifications(notifications.map(n => ({ ...n, is_read: true })))
      setUnreadCount(0)
      toast.success('All marked as read.')
    } catch { toast.error('Failed to update.') }
  }

  const handleDelete = async (id) => {
    try {
      await notificationAPI.delete(id)
      setNotifications(notifications.filter(n => n.id !== id))
    } catch { toast.error('Failed to delete.') }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : 'All caught up!'}
        action={
          <div className="flex gap-2">
            <button onClick={handleGenerate} className="btn-secondary text-xs"><MdRefresh /> Generate Reminders</button>
            {unreadCount > 0 && <button onClick={handleMarkAllRead} className="btn-primary text-xs"><MdDoneAll /> Mark All Read</button>}
          </div>
        }
      />

      <div className="flex gap-2 mb-4">
        <button onClick={() => setShowUnreadOnly(false)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${!showUnreadOnly ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600'}`}>
          All
        </button>
        <button onClick={() => setShowUnreadOnly(true)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${showUnreadOnly ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600'}`}>
          Unread {unreadCount > 0 && `(${unreadCount})`}
        </button>
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon={MdNotifications} title="No notifications" description="You're all caught up. Check back later or generate reminders." />
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <div key={n.id}
              className={`card p-4 flex items-start gap-3 cursor-pointer hover:shadow-md transition-all ${!n.is_read ? 'border-primary-200 dark:border-primary-800 bg-primary-50/30 dark:bg-primary-900/10' : ''}`}
              onClick={() => !n.is_read && handleMarkRead(n.id)}>
              <span className="text-xl flex-shrink-0 mt-0.5">{TYPE_ICONS[n.type] || '🔔'}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className={`text-sm font-medium ${!n.is_read ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>{n.title}</h3>
                  {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-1" />}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{n.message}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{timeAgo(n.created_at)}</p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); handleDelete(n.id) }}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400 hover:text-red-500 flex-shrink-0">
                <MdDelete className="text-sm" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
