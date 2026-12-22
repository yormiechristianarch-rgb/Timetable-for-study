import { useState, useEffect } from 'react'
import { MdBarChart, MdTrendingUp, MdCheckCircle, MdCancel } from 'react-icons/md'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { progressAPI } from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDuration } from '../../utils/helpers'
import toast from 'react-hot-toast'

const PERIODS = [
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
  { value: 'year', label: 'Last Year' },
]

export default function ProgressPage() {
  const [data, setData] = useState(null)
  const [weekly, setWeekly] = useState([])
  const [monthly, setMonthly] = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('week')

  useEffect(() => { fetchData() }, [period])
  useEffect(() => { fetchCharts() }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const { data: res } = await progressAPI.getSummary(period)
      setData(res.data)
    } catch { toast.error('Failed to load progress data.') }
    finally { setLoading(false) }
  }

  const fetchCharts = async () => {
    try {
      const [w, m] = await Promise.all([progressAPI.getWeekly(), progressAPI.getMonthly()])
      setWeekly(w.data.data.map(r => ({ ...r, hours: Math.round(r.minutes / 60 * 10) / 10 })))
      setMonthly(m.data.data.map(r => ({ ...r, hours: Math.round(r.minutes / 60 * 10) / 10 })))
    } catch {}
  }

  if (loading) return <LoadingSpinner />

  const overall = data?.overall || {}
  const bySubject = data?.by_subject || []
  const daily = data?.daily || []

  const dailyChartData = daily.map(d => ({
    date: d.study_date.substring(5),
    hours: Math.round(d.minutes / 60 * 10) / 10,
    sessions: parseInt(d.completed),
  }))

  const pieData = bySubject.filter(s => s.minutes > 0).map(s => ({
    name: s.name, value: parseInt(s.minutes), color: s.color,
  }))

  return (
    <div>
      <PageHeader title="Progress Reports" description="Track your study habits and performance." />

      {/* Period filter */}
      <div className="flex gap-2 mb-6">
        {PERIODS.map(p => (
          <button key={p.value} onClick={() => setPeriod(p.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${period === p.value ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'}`}>
            {p.label}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Hours Studied" value={`${Math.round((overall.total_minutes || 0) / 60 * 10) / 10}h`} icon={MdBarChart} color="primary" />
        <StatCard title="Sessions Done" value={overall.completed_sessions || 0} icon={MdCheckCircle} color="green" />
        <StatCard title="Sessions Missed" value={overall.missed_sessions || 0} icon={MdCancel} color="red" />
        <StatCard title="Completion Rate" value={`${overall.completion_rate || 0}%`} icon={MdTrendingUp} color="purple" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Daily activity */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Daily Study Hours</h2>
          {dailyChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={dailyChartData} margin={{ left: -20, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9CA3AF' }} />
                <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} />
                <Tooltip formatter={(v) => [`${v}h`, 'Hours']} />
                <Bar dataKey="hours" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No data for this period</div>}
        </div>

        {/* Subject breakdown */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Time by Subject</h2>
          {pieData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [`${Math.round(v/60*10)/10}h`, 'Hours']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {pieData.slice(0, 5).map(s => (
                  <div key={s.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                      <span className="text-xs text-gray-600 dark:text-gray-300 truncate">{s.name}</span>
                    </div>
                    <span className="text-xs font-medium text-gray-900 dark:text-white flex-shrink-0">{Math.round(s.value/60*10)/10}h</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No study data yet</div>}
        </div>
      </div>

      {/* Weekly trend */}
      <div className="card p-5 mb-6">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Weekly Study Trend (Last 12 Weeks)</h2>
        {weekly.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={weekly} margin={{ left: -20, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="week_start" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickFormatter={v => v?.substring(5) || ''} />
              <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} />
              <Tooltip formatter={(v) => [`${v}h`, 'Hours']} labelFormatter={v => `Week of ${v}`} />
              <Line type="monotone" dataKey="hours" stroke="#3B82F6" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Not enough data yet</div>}
      </div>

      {/* Subject performance table */}
      {bySubject.length > 0 && (
        <div className="card p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Subject Performance</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-700">
                  <th className="text-left py-2 pr-4 text-xs font-medium text-gray-500 dark:text-gray-400">Subject</th>
                  <th className="text-right py-2 pr-4 text-xs font-medium text-gray-500 dark:text-gray-400">Sessions</th>
                  <th className="text-right py-2 pr-4 text-xs font-medium text-gray-500 dark:text-gray-400">Completed</th>
                  <th className="text-right py-2 text-xs font-medium text-gray-500 dark:text-gray-400">Hours</th>
                </tr>
              </thead>
              <tbody>
                {bySubject.map(s => (
                  <tr key={s.id} className="border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="font-medium text-gray-900 dark:text-white">{s.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 text-right text-gray-600 dark:text-gray-300">{s.total}</td>
                    <td className="py-2.5 pr-4 text-right text-green-600 dark:text-green-400">{s.completed}</td>
                    <td className="py-2.5 text-right font-medium text-gray-900 dark:text-white">{Math.round(s.minutes/60*10)/10}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
