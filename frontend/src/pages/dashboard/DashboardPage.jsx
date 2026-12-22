import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MdBook, MdTimer, MdCheckCircle, MdSchedule, MdAssignment,
  MdTrendingUp, MdAdd, MdCalendarToday
} from 'react-icons/md'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import { dashboardAPI, notificationAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import StatCard from '../../components/common/StatCard'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDate, formatTime, formatDuration, getStatusColor, countdownDays } from '../../utils/helpers'
import { format, parseISO } from 'date-fns'

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes] = await Promise.all([
          dashboardAPI.get(),
          notificationAPI.generateReminders().catch(() => {}),
        ])
        setData(dashRes.data.data)
      } catch (err) {
        console.error('Dashboard error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) return <LoadingSpinner />

  const weeklyChartData = (() => {
    if (!data?.weekly_chart) return []
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const today = new Date()
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today); d.setDate(today.getDate() - 6 + i)
      const dateStr = d.toISOString().split('T')[0]
      const found = data.weekly_chart.find(r => r.study_date === dateStr)
      return { day: days[d.getDay()], minutes: parseInt(found?.minutes || 0) }
    })
  })()

  const stats = data?.week_stats || {}
  const completionRate = data?.all_time?.completion_rate || 0

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl p-6 text-white">
        <h1 className="text-xl font-bold mb-1">Good {getGreeting()}, {user?.full_name?.split(' ')[0]}! 🎓</h1>
        <p className="text-primary-100 text-sm">
          {data?.today_sessions?.length
            ? `You have ${data.today_sessions.length} study session${data.today_sessions.length > 1 ? 's' : ''} scheduled today.`
            : "No sessions scheduled today. Plan your study time!"}
        </p>
        <div className="flex gap-3 mt-4">
          <button onClick={() => navigate('/sessions')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">
            <MdAdd /> New Session
          </button>
          <button onClick={() => navigate('/timetable')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors">
            <MdCalendarToday /> View Timetable
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Subjects" value={data?.subject_count ?? 0} icon={MdBook} color="primary" />
        <StatCard title="This Week" value={`${Math.round((stats.minutes_studied || 0) / 60 * 10) / 10}h`} subtitle="hours studied" icon={MdTimer} color="green" />
        <StatCard title="Completed" value={stats.completed ?? 0} subtitle="this week" icon={MdCheckCircle} color="green" />
        <StatCard title="Completion" value={`${completionRate}%`} subtitle="all time" icon={MdTrendingUp} color="purple" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Today's sessions */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Today's Schedule</h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(new Date())}</span>
          </div>
          {data?.today_sessions?.length ? (
            <div className="space-y-3">
              {data.today_sessions.map(session => (
                <div key={session.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                  <div className="w-1 h-12 rounded-full flex-shrink-0" style={{ backgroundColor: session.subject_color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{session.topic}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{session.subject_name} · {formatTime(session.start_time)} – {formatTime(session.end_time)}</p>
                  </div>
                  <span className={`badge ${getStatusColor(session.status)}`}>{session.status.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <MdSchedule className="text-3xl text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No sessions scheduled for today.</p>
              <button onClick={() => navigate('/sessions')} className="mt-3 btn-primary text-xs">Schedule a Session</button>
            </div>
          )}
        </div>

        {/* Upcoming exams */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Upcoming Exams</h2>
          {data?.upcoming_exams?.length ? (
            <div className="space-y-3">
              {data.upcoming_exams.map(exam => {
                const days = exam.days_until
                return (
                  <div key={exam.id} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{exam.title}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{exam.subject_name}</p>
                      </div>
                      <span className={`badge flex-shrink-0 ${days <= 3 ? 'bg-red-100 text-red-700' : days <= 7 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                        {days === 0 ? 'Today!' : `${days}d`}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{formatDate(exam.exam_date)}</p>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <MdAssignment className="text-3xl text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No upcoming exams in the next 30 days.</p>
            </div>
          )}
        </div>
      </div>

      {/* Weekly chart */}
      <div className="card p-5">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Study Activity – Last 7 Days</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={weeklyChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#9CA3AF' }} />
            <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} tickFormatter={(v) => `${Math.round(v/60)}h`} />
            <Tooltip formatter={(v) => [`${Math.round(v/60*10)/10}h`, 'Studied']} labelStyle={{ fontSize: 12 }} />
            <Bar dataKey="minutes" fill="#3B82F6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
