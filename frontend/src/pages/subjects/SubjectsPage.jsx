import { useState, useEffect } from 'react'
import { MdAdd, MdEdit, MdDelete, MdBook } from 'react-icons/md'
import { subjectAPI } from '../../services/api'
import PageHeader from '../../components/common/PageHeader'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import EmptyState from '../../components/common/EmptyState'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { getPriorityColor, formatDuration } from '../../utils/helpers'
import toast from 'react-hot-toast'

const COLORS = ['#3B82F6','#10B981','#8B5CF6','#F59E0B','#EF4444','#EC4899','#06B6D4','#84CC16','#F97316','#6366F1']
const DEFAULT_FORM = { name: '', code: '', description: '', color: '#3B82F6', priority: 'medium', weekly_hours_target: '' }

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, name: '' })
  const [form, setForm] = useState(DEFAULT_FORM)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { fetchSubjects() }, [])

  const fetchSubjects = async () => {
    setLoading(true)
    try {
      const { data } = await subjectAPI.getAll()
      setSubjects(data.data)
    } catch { toast.error('Failed to load subjects.') }
    finally { setLoading(false) }
  }

  const openAdd = () => { setForm(DEFAULT_FORM); setEditing(null); setModalOpen(true) }
  const openEdit = (s) => {
    setForm({ name: s.name, code: s.code || '', description: s.description || '', color: s.color, priority: s.priority, weekly_hours_target: s.weekly_hours_target || '' })
    setEditing(s.id)
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const { data } = await subjectAPI.update(editing, form)
        setSubjects(subjects.map(s => s.id === editing ? data.data : s))
        toast.success('Subject updated.')
      } else {
        const { data } = await subjectAPI.create(form)
        setSubjects([data.data, ...subjects])
        toast.success('Subject created.')
      }
      setModalOpen(false)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save subject.')
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await subjectAPI.delete(deleteDialog.id)
      setSubjects(subjects.filter(s => s.id !== deleteDialog.id))
      toast.success('Subject deleted.')
      setDeleteDialog({ open: false, id: null, name: '' })
    } catch { toast.error('Failed to delete subject.') }
    finally { setDeleting(false) }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <PageHeader
        title="My Subjects"
        description={`${subjects.length} subject${subjects.length !== 1 ? 's' : ''} registered`}
        action={<button onClick={openAdd} className="btn-primary"><MdAdd /> Add Subject</button>}
      />

      {subjects.length === 0 ? (
        <EmptyState icon={MdBook} title="No subjects yet"
          description="Add your subjects to start planning study sessions."
          action={<button onClick={openAdd} className="btn-primary"><MdAdd /> Add Subject</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map(s => (
            <div key={s.id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex-shrink-0" style={{ backgroundColor: s.color + '30' }}>
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{s.name}</h3>
                    {s.code && <p className="text-xs text-gray-500 dark:text-gray-400">{s.code}</p>}
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => openEdit(s)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-500">
                    <MdEdit className="text-base" />
                  </button>
                  <button onClick={() => setDeleteDialog({ open: true, id: s.id, name: s.name })}
                    className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-gray-500 hover:text-red-600">
                    <MdDelete className="text-base" />
                  </button>
                </div>
              </div>
              {s.description && <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">{s.description}</p>}
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`badge ${getPriorityColor(s.priority)}`}>{s.priority}</span>
                {s.weekly_hours_target > 0 && <span className="badge bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">{s.weekly_hours_target}h/week</span>}
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 grid grid-cols-2 gap-2 text-center">
                <div>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{s.completed_sessions || 0}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Sessions done</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">{formatDuration(parseInt(s.total_minutes_studied) || 0)}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total studied</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Subject' : 'Add New Subject'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject Name *</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="input-field" placeholder="e.g. Mathematics" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject Code</label>
              <input value={form.code} onChange={e => setForm({...form, code: e.target.value})}
                className="input-field" placeholder="e.g. MATH101" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
              <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})} className="input-field">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Weekly Hours Target</label>
              <input type="number" min="0" max="168" step="0.5" value={form.weekly_hours_target}
                onChange={e => setForm({...form, weekly_hours_target: e.target.value})}
                className="input-field" placeholder="e.g. 10" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
              <div className="flex gap-2 flex-wrap mt-1">
                {COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setForm({...form, color: c})}
                    className={`w-7 h-7 rounded-full transition-transform ${form.color === c ? 'scale-125 ring-2 ring-offset-2 ring-gray-400' : 'hover:scale-110'}`}
                    style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})}
                className="input-field resize-none" rows={3} placeholder="Brief description of the subject..." />
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update Subject' : 'Add Subject'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, id: null, name: '' })}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Subject"
        message={`Delete "${deleteDialog.name}"? All associated study sessions will also be removed.`}
      />
    </div>
  )
}
