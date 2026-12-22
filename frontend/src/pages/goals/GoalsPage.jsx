import { useState, useEffect } from 'react'
import { MdAdd, MdEdit, MdDelete, MdFlag, MdTrendingUp } from 'react-icons/md'
import { goalAPI, subjectAPI } from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDate, getStatusColor } from '../../utils/helpers'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const DEFAULT_FORM = { subject_id: '', title: '', description: '', target_hours: '', target_sessions: '', start_date: format(new Date(), 'yyyy-MM-dd'), end_date: '', status: 'active', progress_percentage: 0 }

export default function GoalsPage() {
  const [goals, setGoals] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null })
  const [form, setForm] = useState(DEFAULT_FORM)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { Promise.all([fetchGoals(), fetchSubjects()]) }, [])

  const fetchGoals = async () => {
    setLoading(true)
    try { const { data } = await goalAPI.getAll(); setGoals(data.data) }
    catch { toast.error('Failed to load goals.') }
    finally { setLoading(false) }
  }

  const fetchSubjects = async () => {
    try { const { data } = await subjectAPI.getAll(); setSubjects(data.data) } catch {}
  }

  const openAdd = () => { setForm(DEFAULT_FORM); setEditing(null); setModalOpen(true) }
  const openEdit = (g) => {
    setForm({ subject_id: g.subject_id || '', title: g.title, description: g.description || '', target_hours: g.target_hours || '', target_sessions: g.target_sessions || '', start_date: g.start_date, end_date: g.end_date, status: g.status, progress_percentage: g.progress_percentage || 0 })
    setEditing(g.id); setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const payload = { ...form, subject_id: form.subject_id || null, target_hours: form.target_hours || null, target_sessions: form.target_sessions || null }
      if (editing) {
        const { data } = await goalAPI.update(editing, payload)
        setGoals(goals.map(g => g.id === editing ? data.data : g))
        toast.success('Goal updated.')
      } else {
        const { data } = await goalAPI.create(payload)
        setGoals([data.data, ...goals])
        toast.success('Goal created.')
      }
      setModalOpen(false)
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save goal.') }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try { await goalAPI.delete(deleteDialog.id); setGoals(goals.filter(g => g.id !== deleteDialog.id)); toast.success('Deleted.'); setDeleteDialog({ open: false, id: null }) }
    catch { toast.error('Failed to delete.') }
    finally { setDeleting(false) }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <PageHeader title="Study Goals" description={`${goals.length} goal${goals.length !== 1 ? 's' : ''}`}
        action={<button onClick={openAdd} className="btn-primary"><MdAdd /> New Goal</button>} />

      {goals.length === 0 ? (
        <EmptyState icon={MdFlag} title="No study goals" description="Set goals to track your learning progress."
          action={<button onClick={openAdd} className="btn-primary"><MdAdd /> New Goal</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map(goal => (
            <div key={goal.id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center">
                    <MdFlag className="text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{goal.title}</h3>
                    {goal.subject_name && <p className="text-xs text-gray-500 dark:text-gray-400">{goal.subject_name}</p>}
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => openEdit(goal)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400"><MdEdit className="text-sm" /></button>
                  <button onClick={() => setDeleteDialog({ open: true, id: goal.id })} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-gray-400 hover:text-red-600"><MdDelete className="text-sm" /></button>
                </div>
              </div>

              {goal.description && <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">{goal.description}</p>}

              {/* Progress bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Progress</span>
                  <span className="text-xs font-semibold text-gray-900 dark:text-white">{Math.round(goal.progress_percentage || 0)}%</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                  <div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${Math.min(goal.progress_percentage || 0, 100)}%` }} />
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className={`badge ${getStatusColor(goal.status)}`}>{goal.status}</span>
                {goal.target_hours && <span className="badge bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">🎯 {goal.target_hours}h target</span>}
              </div>
              <p className="text-xs text-gray-400 dark:text-gray-500">{formatDate(goal.start_date)} – {formatDate(goal.end_date)}</p>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Goal' : 'Create Study Goal'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Goal Title *</label>
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="input-field" placeholder="e.g. Master Calculus" required />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject (optional)</label>
              <select value={form.subject_id} onChange={e => setForm({...form, subject_id: e.target.value})} className="input-field">
                <option value="">All subjects / General</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date *</label>
              <input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date *</label>
              <input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Target Hours</label>
              <input type="number" min="0" step="0.5" value={form.target_hours} onChange={e => setForm({...form, target_hours: e.target.value})} className="input-field" placeholder="e.g. 50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Target Sessions</label>
              <input type="number" min="0" value={form.target_sessions} onChange={e => setForm({...form, target_sessions: e.target.value})} className="input-field" placeholder="e.g. 20" />
            </div>
            {editing && <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="input-field">
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="paused">Paused</option>
                  <option value="abandoned">Abandoned</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Progress %</label>
                <input type="number" min="0" max="100" value={form.progress_percentage} onChange={e => setForm({...form, progress_percentage: e.target.value})} className="input-field" />
              </div>
            </>}
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="input-field resize-none" rows={2} placeholder="Describe your learning goal..." />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Update Goal' : 'Create Goal'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null })}
        onConfirm={handleDelete} loading={deleting} title="Delete Goal" message="Delete this study goal? This cannot be undone." />
    </div>
  )
}
