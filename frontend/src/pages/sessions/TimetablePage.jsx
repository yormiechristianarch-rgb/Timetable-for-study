import { useState, useEffect, useCallback } from 'react'
import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay, parseISO } from 'date-fns'
import enUS from 'date-fns/locale/en-US'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { sessionAPI, subjectAPI } from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import Modal from '../../components/common/Modal'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatTime, formatDuration, getStatusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'

const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales: { 'en-US': enUS } })

export default function TimetablePage() {
  const [sessions, setSessions] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('week')
  const [date, setDate] = useState(new Date())
  const [selectedSession, setSelectedSession] = useState(null)

  useEffect(() => {
    Promise.all([fetchSessions(), fetchSubjects()])
  }, [])

  const fetchSessions = async () => {
    setLoading(true)
    try {
      const { data } = await sessionAPI.getAll()
      setSessions(data.data)
    } catch { toast.error('Failed to load timetable.') }
    finally { setLoading(false) }
  }

  const fetchSubjects = async () => {
    try { const { data } = await subjectAPI.getAll(); setSubjects(data.data) } catch {}
  }

  const events = sessions.map(s => {
    const dateStr = s.study_date
    const startStr = s.start_time.substring(0, 5)
    const endStr = s.end_time.substring(0, 5)
    const [sy, sm, sd] = dateStr.split('-').map(Number)
    const [sh, smin] = startStr.split(':').map(Number)
    const [eh, emin] = endStr.split(':').map(Number)
    return {
      id: s.id,
      title: s.topic,
      start: new Date(sy, sm - 1, sd, sh, smin),
      end: new Date(sy, sm - 1, sd, eh, emin),
      resource: s,
    }
  })

  const eventStyleGetter = (event) => ({
    style: {
      backgroundColor: event.resource.subject_color || '#3B82F6',
      borderRadius: '6px',
      color: '#fff',
      border: 'none',
      fontSize: '12px',
      padding: '2px 6px',
      opacity: event.resource.status === 'missed' ? 0.5 : 1,
    }
  })

  const handleSelectEvent = (event) => setSelectedSession(event.resource)

  const handleMarkComplete = async (id) => {
    try {
      await sessionAPI.updateStatus(id, 'completed')
      setSessions(sessions.map(s => s.id === id ? { ...s, status: 'completed' } : s))
      setSelectedSession(prev => prev ? { ...prev, status: 'completed' } : null)
      toast.success('Session completed!')
    } catch { toast.error('Failed to update.') }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <PageHeader title="My Timetable" description="Visual calendar of all your study sessions." />

      <div className="card p-4 md:p-6" style={{ height: 'calc(100vh - 220px)', minHeight: '500px' }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          eventPropGetter={eventStyleGetter}
          onSelectEvent={handleSelectEvent}
          views={['month', 'week', 'day', 'agenda']}
          step={30}
          timeslots={2}
          popup
          style={{ height: '100%' }}
          className="text-sm"
        />
      </div>

      {/* Session detail modal */}
      <Modal isOpen={!!selectedSession} onClose={() => setSelectedSession(null)} title="Session Details" size="sm">
        {selectedSession && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-3 h-10 rounded-full" style={{ backgroundColor: selectedSession.subject_color }} />
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{selectedSession.topic}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{selectedSession.subject_name}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Date</p>
                <p className="font-medium text-gray-900 dark:text-white">{selectedSession.study_date}</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Time</p>
                <p className="font-medium text-gray-900 dark:text-white">{formatTime(selectedSession.start_time)} – {formatTime(selectedSession.end_time)}</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Duration</p>
                <p className="font-medium text-gray-900 dark:text-white">{formatDuration(selectedSession.duration_minutes)}</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Status</p>
                <span className={`badge ${getStatusColor(selectedSession.status)}`}>{selectedSession.status.replace('_', ' ')}</span>
              </div>
            </div>
            {selectedSession.objectives && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Learning Objectives</p>
                <p className="text-sm text-gray-700 dark:text-gray-300">{selectedSession.objectives}</p>
              </div>
            )}
            {selectedSession.status === 'scheduled' && (
              <button onClick={() => handleMarkComplete(selectedSession.id)} className="btn-primary w-full">
                Mark as Completed
              </button>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
