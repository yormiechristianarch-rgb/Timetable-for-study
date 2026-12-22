import { useState, useEffect } from 'react'
import { MdAdd, MdEdit, MdDelete, MdAssignment, MdAlarm } from 'react-icons/md'
import { examAPI, subjectAPI } from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDate, formatTime, getStatusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const DEFAULT_FORM = { subject_id: '', title: '', exam_date: format(new Date(), 'yyyy-MM-dd'), exam_time: '', venue: '', duration_minutes: '', topics_to_cover: '', preparation_status: 'not_started', notes: '' }

const STATUS_LABELS = { not_started: 'Not Started', in_progress: 'Preparing', ready: 'Ready', completed: 'Completed' }

export default function ExaminationsPage() {
  const [exams, setExams] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null })
  const [form, setForm] = useState(DEFAULT_FORM)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    Promise.all([fetchExams(), fetchSubjects()])
  }, [])

  const fetchExams = async () => {
    setLoading(true)
    try { const { data } = await examAPI.getAll(); setExams(data.data) }
    catch { toast.error('Failed to load examinations.') }
    finally { setLoading(false) }
  }

  const fetchSubjects = async () => {
    try { const { data } = await subjectAPI.getAll(); setSubjects(data.data) } catch {}
  }

  const openAdd = () => { setForm({ ...DEFAULT_FORM, subject_id: subjects[0]?.id || '' }); setEditing(null); setModalOpen(true) }
  const openEdit = (e) => {
    setForm({ subject_id: e.subject_id, title: e.title, exam_date: e.exam_date, exam_time: e.exam_time?.substring(0, 5) || '', venue: e.venue || '', duration_minutes: e.duration_minutes || '', topics_to_cover: e.topics_to_cover || '', preparation_status: e.preparation_status, notes: e.notes || '' })
    setEditing(e.id); setModalOpen(true)
  }

  const handleSave = async (ev) => {
    ev.preventDefault(); setSaving(true)
    try {
      const payload = { ...form, exam_time: form.exam_time || null, duration_minutes: form.duration_minutes || null }
      if (editing) {
        const { data } = await examAPI.update(editing, payload)
        setExams(exams.map(e => e.id === editing ? data.data : e))
        toast.success('Examination updated.')
      } else {
        const { data } = await examAPI.create(payload)
        setExams([...exams, data.data].sort((a, b) => a.exam_date.localeCompare(b.exam_date)))
        toast.success('Examination added.')
      }
      setModalOpen(false)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save.') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try { await examAPI.delete(deleteDialog.id); setExams(exams.filter(e => e.id !== deleteDialog.id)); toast.success('Deleted.'); setDeleteDialog({ open: false, id: null }) }
    catch { toast.error('Failed to delete.') }
    finally { setDeleting(false) }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <PageHeader title="Examinations" description={`${exams.length} examination${exams.length !== 1 ? 's' : ''} scheduled`}
        action={<button onClick={openAdd} className="btn-primary"><MdAdd /> Add Exam</button>} />

      {exams.length === 0 ? (
        <EmptyState icon={MdAssignment} title="No examinations" description="Add your upcoming exams to stay prepared."
          action={<button onClick={openAdd} className="btn-primary"><MdAdd /> Add Exam</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {exams.map(exam => {
            const days = exam.days_until
            const urgent = typeof days === 'number' && days >= 0 && days <= 7
            return (
              <div key={exam.id} className={`card p-5 ${urgent ? 'border-red-200 dark:border-red-800' : ''}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: exam.subject_color + '30' }}>
                      <MdAssignment className="text-sm" style={{ color: exam.subject_color }} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white line-clamp-1">{exam.title}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{exam.subject_name}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(exam)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400"><MdEdit className="text-sm" /></button>
                    <button onClick={() => setDeleteDialog({ open: true, id: exam.id })} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-gray-400 hover:text-red-600"><MdDelete className="text-sm" /></button>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-1.5"><MdAlarm className="text-sm" /> {formatDate(exam.exam_date)}{exam.exam_time && ` at ${formatTime(exam.exam_time)}`}</div>
                  {exam.venue && <div className="flex items-center gap-1.5">📍 {exam.venue}</div>}
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className={`badge ${getStatusColor(exam.preparation_status)}`}>{STATUS_LABELS[exam.preparation_status]}</span>
                  {typeof days === 'number' && days >= 0 && (
                    <span className={`text-xs font-bold ${days <= 3 ? 'text-red-600' : days <= 7 ? 'text-yellow-600' : 'text-green-600'}`}>
                      {days === 0 ? 'Today!' : `${days} day${days !== 1 ? 's' : ''} away`}
                    </span>
                  )}
                </div>

                {exam.topics_to_cover && (
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Topics to cover</p>
                    <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">{exam.topics_to_cover}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Examination' : 'Add Examination'} size="lg">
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
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Exam Title *</label>
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="input-field" placeholder="e.g. Final Exam" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
              <input type="date" value={form.exam_date} onChange={e => setForm({...form, exam_date: e.target.value})} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time</label>
              <input type="time" value={form.exam_time} onChange={e => setForm({...form, exam_time: e.target.value})} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Venue</label>
              <input value={form.venue} onChange={e => setForm({...form, venue: e.target.value})} className="input-field" placeholder="Exam hall, room..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Duration (mins)</label>
              <input type="number" min="0" value={form.duration_minutes} onChange={e => setForm({...form, duration_minutes: e.target.value})} className="input-field" placeholder="e.g. 180" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Preparation Status</label>
              <select value={form.preparation_status} onChange={e => setForm({...form, preparation_status: e.target.value})} className="input-field">
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="ready">Ready</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Topics to Cover</label>
              <textarea value={form.topics_to_cover} onChange={e => setForm({...form, topics_to_cover: e.target.value})} className="input-field resize-none" rows={3} placeholder="List the topics you need to study..." />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Update' : 'Add Exam'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null })}
        onConfirm={handleDelete} loading={deleting} title="Delete Examination" message="Delete this examination record? This cannot be undone." />
    </div>
  )
}
