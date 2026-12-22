import { useState, useEffect } from 'react'
import { MdAdd, MdEdit, MdDelete, MdCheckCircle, MdTimer, MdFilterList } from 'react-icons/md'
import { sessionAPI, subjectAPI } from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDate, formatTime, formatDuration, getStatusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const DEFAULT_FORM = {
  subject_id: '', study_date: format(new Date(), 'yyyy-MM-dd'),
  start_time: '09:00', end_time: '11:00', topic: '', objectives: '', notes: ''
}

const STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'missed', 'rescheduled']

export default function SessionsPage() {
  const [sessions, setSessions] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null })
  const [form, setForm] = useState(DEFAULT_FORM)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')

  useEffect(() => {
    Promise.all([fetchSessions(), fetchSubjects()])
  }, [filterStatus])

  const fetchSessions = async () => {
    setLoading(true)
    try {
      const { data } = await sessionAPI.getAll(filterStatus ? { status: filterStatus } : {})
      setSessions(data.data)
    } catch { toast.error('Failed to load sessions.') }
    finally { setLoading(false) }
  }

  const fetchSubjects = async () => {
    try {
      const { data } = await subjectAPI.getAll()
      setSubjects(data.data)
    } catch {}
  }

  const openAdd = () => {
    setForm({ ...DEFAULT_FORM, subject_id: subjects[0]?.id || '' })
    setEditing(null); setModalOpen(true)
  }

  const openEdit = (s) => {
    setForm({
      subject_id: s.subject_id, study_date: s.study_date,
      start_time: s.start_time.substring(0, 5), end_time: s.end_time.substring(0, 5),
      topic: s.topic, objectives: s.objectives || '', notes: s.notes || ''
    })
    setEditing(s.id); setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (form.start_time >= form.end_time) return toast.error('End time must be after start time.')
    setSaving(true)
    try {
      if (editing) {
        const { data } = await sessionAPI.update(editing, form)
        setSessions(sessions.map(s => s.id === editing ? { ...s, ...data.data } : s))
        toast.success('Session updated.')
      } else {
        const { data } = await sessionAPI.create(form)
        setSessions([data.data, ...sessions])
        toast.success('Session scheduled.')
      }
      setModalOpen(false)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save session.')
    } finally { setSaving(false) }
  }

  const handleMarkComplete = async (id) => {
    try {
      await sessionAPI.updateStatus(id, 'completed')
      setSessions(sessions.map(s => s.id === id ? { ...s, status: 'completed' } : s))
      toast.success('Session marked as completed!')
    } catch { toast.error('Failed to update status.') }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await sessionAPI.delete(deleteDialog.id)
      setSessions(sessions.filter(s => s.id !== deleteDialog.id))
      toast.success('Session deleted.')
      setDeleteDialog({ open: false, id: null })
    } catch { toast.error('Failed to delete session.') }
    finally { setDeleting(false) }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <PageHeader
        title="Study Sessions"
        description={`${sessions.length} session${sessions.length !== 1 ? 's' : ''}`}
        action={<button onClick={openAdd} className="btn-primary"><MdAdd /> New Session</button>}
      />

      {/* Filter */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <button onClick={() => setFilterStatus('')} className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${!filterStatus ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'}`}>
          All
        </button>
        {STATUS_OPTIONS.map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${filterStatus === s ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'}`}>
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {sessions.length === 0 ? (
        <EmptyState icon={MdTimer} title="No study sessions found"
          description="Schedule your first study session to start tracking your progress."
          action={<button onClick={openAdd} className="btn-primary"><MdAdd /> New Session</button>} />
      ) : (
        <div className="space-y-3">
          {sessions.map(session => (
            <div key={session.id} className="card p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-1 h-full min-h-[3rem] rounded-full flex-shrink-0 self-stretch" style={{ backgroundColor: session.subject_color }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{session.topic}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {session.subject_name} · {formatDate(session.study_date)} · {formatTime(session.start_time)} – {formatTime(session.end_time)} ({formatDuration(session.duration_minutes)})
                      </p>
                      {session.objectives && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 line-clamp-1">{session.objectives}</p>}
                    </div>
                    <span className={`badge flex-shrink-0 ${getStatusColor(session.status)}`}>{session.status.replace('_', ' ')}</span>
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  {session.status === 'scheduled' && (
                    <button onClick={() => handleMarkComplete(session.id)} title="Mark complete"
                      className="p-1.5 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg text-gray-400 hover:text-green-600">
                      <MdCheckCircle className="text-base" />
                    </button>
                  )}
                  <button onClick={() => openEdit(session)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400">
                    <MdEdit className="text-base" />
                  </button>
                  <button onClick={() => setDeleteDialog({ open: true, id: session.id })}
                    className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-gray-400 hover:text-red-600">
                    <MdDelete className="text-base" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Session' : 'Schedule Study Session'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject *</label>
              <select value={form.subject_id} onChange={e => setForm({...form, subject_id: e.target.value})} className="input-field" required>
                <option value="">Select subject...</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Topic *</label>
              <input value={form.topic} onChange={e => setForm({...form, topic: e.target.value})}
                className="input-field" placeholder="What will you study?" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
              <input type="date" value={form.study_date} onChange={e => setForm({...form, study_date: e.target.value})} className="input-field" required />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Time *</label>
                <input type="time" value={form.start_time} onChange={e => setForm({...form, start_time: e.target.value})} className="input-field" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Time *</label>
                <input type="time" value={form.end_time} onChange={e => setForm({...form, end_time: e.target.value})} className="input-field" required />
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Learning Objectives</label>
              <textarea value={form.objectives} onChange={e => setForm({...form, objectives: e.target.value})}
                className="input-field resize-none" rows={2} placeholder="What do you want to achieve in this session?" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
              <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
                className="input-field resize-none" rows={2} placeholder="Any additional notes..." />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update Session' : 'Schedule Session'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null })}
        onConfirm={handleDelete} loading={deleting}
        title="Delete Session" message="Delete this study session? This action cannot be undone." />
    </div>
  )
}
