import { useState, useMemo } from 'react'
import { X } from 'lucide-react'
import { useCollectors } from '../context/CollectorContext'
import { useToast } from '../context/ToastContext'
import {
  formatDate,
  isOverdue,
  getNextRecurringDate,
  toDateInputValue,
  getContactStatus,
} from '../utils/dateUtils'
import ConfirmDialog from '../components/ConfirmDialog'

const RECURRING_LABELS = {
  none: 'One-time',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
}

function Reminders() {
  const {
    collectors,
    reminders,
    addReminder,
    updateReminder,
    deleteReminder,
    completeReminder,
    markContacted,
    getCollectorsDueForContact,
  } = useCollectors()
  const toast = useToast()

  const [tab, setTab] = useState('active')
  const [showForm, setShowForm] = useState(false)
  const [editingReminder, setEditingReminder] = useState(null)
  const [deletingReminder, setDeletingReminder] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: toDateInputValue(new Date()),
    collectorIds: [],
    recurring: 'none',
  })

  const dueCollectors = useMemo(() => getCollectorsDueForContact(90), [getCollectorsDueForContact])
  const activeReminders = useMemo(
    () => reminders.filter((r) => !r.completed).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
    [reminders]
  )
  const overdueReminders = useMemo(() => activeReminders.filter((r) => isOverdue(r.dueDate)), [activeReminders])
  const completedReminders = useMemo(
    () => reminders.filter((r) => r.completed).sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0)),
    [reminders]
  )

  const visibleList = tab === 'overdue' ? overdueReminders : tab === 'completed' ? completedReminders : activeReminders

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      dueDate: toDateInputValue(new Date()),
      collectorIds: [],
      recurring: 'none',
    })
    setEditingReminder(null)
    setShowForm(false)
  }

  const openEdit = (reminder) => {
    setEditingReminder(reminder)
    setFormData({
      title: reminder.title || '',
      description: reminder.description || '',
      dueDate: reminder.dueDate || toDateInputValue(new Date()),
      collectorIds: reminder.collectorIds || [],
      recurring: reminder.recurring || 'none',
    })
    setShowForm(true)
  }

  const createQuarterlyReminder = () => {
    const nextQuarter = getNextRecurringDate(new Date(), 'quarterly')
    setEditingReminder(null)
    setFormData({
      title: 'Quarterly Collector Outreach',
      description: 'Check in with collectors and galleries about new work, studio visits, and upcoming exhibitions.',
      dueDate: toDateInputValue(nextQuarter),
      collectorIds: dueCollectors.map((c) => c.id),
      recurring: 'quarterly',
    })
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.dueDate) return
    setIsSaving(true)
    try {
      if (editingReminder) {
        await updateReminder(editingReminder.id, {
          title: formData.title.trim(),
          description: formData.description.trim() || undefined,
          dueDate: formData.dueDate,
          collectorIds: formData.collectorIds,
          recurring: formData.recurring,
        })
        toast.success('Reminder updated')
      } else {
        await addReminder(formData)
        toast.success('Reminder created')
      }
      resetForm()
    } catch {
      toast.error('Could not save reminder')
    } finally {
      setIsSaving(false)
    }
  }

  const handleComplete = async (reminder) => {
    try {
      await completeReminder(reminder.id)
      const freq = reminder.recurring
      if (freq && freq !== 'none') {
        const nextDate = getNextRecurringDate(reminder.dueDate || new Date(), freq)
        await addReminder({
          title: reminder.title,
          description: reminder.description,
          dueDate: toDateInputValue(nextDate),
          collectorIds: reminder.collectorIds || [],
          recurring: freq,
        })
        toast.success(`Completed — next scheduled for ${formatDate(nextDate)}`)
      } else {
        toast.success('Completed')
      }
    } catch {
      toast.error('Could not complete reminder')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingReminder) return
    try {
      await deleteReminder(deletingReminder.id)
      toast.success('Deleted')
      setDeletingReminder(null)
    } catch {
      toast.error('Could not delete reminder')
    }
  }

  const getCollectorName = (id) => collectors.find((c) => c.id === id)?.name || 'Unknown'

  return (
    <div>
      <header className="page-header">
        <h1 className="page-header__title">Outreach Reminders</h1>
        <div className="page-header__actions">
          <button type="button" className="btn" onClick={createQuarterlyReminder}>
            Schedule quarterly
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            New reminder
          </button>
        </div>
      </header>

      {dueCollectors.length > 0 && (
        <div style={{ marginBottom: 'var(--space-6)', paddingBottom: 'var(--space-4)', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
            <span className="status-inline soon">
              <span className="status-dot in-progress" />
              {dueCollectors.length} contact{dueCollectors.length !== 1 ? 's' : ''} due for outreach (90+ days)
            </span>
            <button type="button" className="btn-text" onClick={createQuarterlyReminder}>
              Create reminder
            </button>
          </div>
          <div className="due-collectors-list">
            {dueCollectors.slice(0, 5).map((c) => {
              const status = getContactStatus(c.lastContactedAt)
              return (
                <div key={c.id} className="due-collector-row">
                  <span>
                    {c.name}{' '}
                    <span style={{ color: 'var(--ink-subtle)', fontSize: 'var(--text-xs)' }}>{status.label}</span>
                  </span>
                  <button
                    type="button"
                    className="btn-text"
                    onClick={async () => {
                      await markContacted(c.id)
                      toast.success(`Marked ${c.name} as contacted`)
                    }}
                  >
                    Mark contacted
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'active'} className={`tab ${tab === 'active' ? 'active' : ''}`} onClick={() => setTab('active')}>
            Active <span className="tab__count">{activeReminders.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'overdue'} className={`tab ${tab === 'overdue' ? 'active' : ''}`} onClick={() => setTab('overdue')}>
            Overdue <span className="tab__count">{overdueReminders.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'completed'} className={`tab ${tab === 'completed' ? 'active' : ''}`} onClick={() => setTab('completed')}>
            Completed <span className="tab__count">{completedReminders.length}</span>
          </button>
        </div>
      </div>

      {visibleList.length === 0 ? (
        <div className="empty-state">
          <h3>{tab === 'overdue' ? 'Nothing overdue' : tab === 'completed' ? 'No completed reminders' : 'No active reminders'}</h3>
        </div>
      ) : (
        <div className="ledger">
          {visibleList.map((reminder) => {
            const overdue = !reminder.completed && isOverdue(reminder.dueDate)
            const hasRecurring = reminder.recurring && reminder.recurring !== 'none'
            return (
              <article key={reminder.id} className={`ledger-row ${reminder.completed ? 'completed' : ''}`}>
                <div className="ledger-row__main">
                  <div className="ledger-row__title-line">
                    <span className={`status-dot ${overdue ? 'urgent' : reminder.completed ? 'completed' : 'not-started'}`} />
                    <span className="ledger-row__title serif">{reminder.title}</span>
                    {hasRecurring && <span className="tag">{RECURRING_LABELS[reminder.recurring] || reminder.recurring}</span>}
                  </div>
                  {reminder.description && (
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-muted)', marginTop: 4 }}>
                      {reminder.description}
                    </p>
                  )}
                  <div className="ledger-row__meta">
                    <span style={overdue ? { color: 'var(--alizarin)' } : undefined}>
                      {reminder.completed
                        ? `Completed ${formatDate(reminder.completedAt)}`
                        : `Due ${formatDate(reminder.dueDate)}${overdue ? ' (overdue)' : ''}`}
                    </span>
                    {reminder.collectorIds?.length > 0 && (
                      <span>{reminder.collectorIds.map(getCollectorName).join(', ')}</span>
                    )}
                  </div>
                </div>
                <div className="ledger-row__actions">
                  {!reminder.completed && (
                    <>
                      <button type="button" className="btn-text" style={{ color: 'var(--viridian)', fontWeight: 500 }} onClick={() => handleComplete(reminder)}>
                        Complete
                      </button>
                      <button type="button" className="btn-text" onClick={() => openEdit(reminder)}>Edit</button>
                    </>
                  )}
                  <button type="button" className="btn-text danger" onClick={() => setDeletingReminder(reminder)}>Delete</button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {showForm && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && !isSaving && resetForm()}
        >
          <div className="modal">
            <header className="modal-header">
              <h2 className="modal-title">{editingReminder ? 'Edit reminder' : 'New reminder'}</h2>
              <button type="button" className="modal-close" onClick={resetForm} disabled={isSaving} aria-label="Close">
                <X size={16} />
              </button>
            </header>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="rem-title">Title</label>
                <input id="rem-title" className="form-input" value={formData.title} onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))} required autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rem-desc">Description</label>
                <textarea id="rem-desc" className="form-textarea" rows={2} value={formData.description} onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="rem-date">Due date</label>
                  <input id="rem-date" type="date" className="form-input" value={formData.dueDate} onChange={(e) => setFormData((p) => ({ ...p, dueDate: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="rem-rec">Repeat</label>
                  <select id="rem-rec" className="form-select" value={formData.recurring} onChange={(e) => setFormData((p) => ({ ...p, recurring: e.target.value }))}>
                    <option value="none">One-time</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Link contacts</label>
                <div className="collector-checklist">
                  {collectors.length === 0 ? (
                    <span className="form-hint">No contacts added yet.</span>
                  ) : (
                    collectors.map((c) => (
                      <label key={c.id} className="form-checkbox-label">
                        <input
                          type="checkbox"
                          checked={formData.collectorIds.includes(c.id)}
                          onChange={(e) => {
                            const nextIds = e.target.checked
                              ? [...formData.collectorIds, c.id]
                              : formData.collectorIds.filter((id) => id !== c.id)
                            setFormData((p) => ({ ...p, collectorIds: nextIds }))
                          }}
                        />
                        <span>{c.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={resetForm} disabled={isSaving}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSaving}>
                  {isSaving ? 'Saving...' : editingReminder ? 'Save changes' : 'Create reminder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingReminder)}
        title={`Delete "${deletingReminder?.title || 'reminder'}"?`}
        message="This permanently removes the reminder."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingReminder(null)}
      />
    </div>
  )
}

export default Reminders
