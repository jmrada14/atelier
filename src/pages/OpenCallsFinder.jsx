import { useState, useMemo } from 'react'
import { Search } from 'lucide-react'
import { useOpenCalls, DATA_SOURCES } from '../hooks/useOpenCalls'
import { useToast } from '../context/ToastContext'
import { daysUntil } from '../utils/dateUtils'
import CallCard from '../components/CallCard'
import CustomCallModal from '../components/CustomCallModal'
import LocationInput from '../components/LocationInput'
import ConfirmDialog from '../components/ConfirmDialog'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'recommended', label: 'Best match' },
  { key: 'bookmarked', label: 'Bookmarked' },
  { key: 'applied', label: 'Applied' },
]

const MEDIUM_OPTIONS = [
  'Painting', 'Drawing', 'Sculpture', 'Photography', 'Mixed Media',
  'Digital Art', 'Video', 'Installation', 'Performance', 'Printmaking',
  'Ceramics', 'Textile', 'Fiber', 'Glass', 'Metal', 'Wood',
]

function OpenCallsFinder() {
  const toast = useToast()
  const {
    calls,
    preferences,
    loading,
    fetchOpenCalls,
    toggleBookmark,
    markApplied,
    updateApplicationStatus,
    updateChecklist,
    toggleHidden,
    updateCallNotes,
    updatePreferences,
    addCustomCall,
    updateCustomCall,
    deleteCustomCall,
    getGoogleCalendarUrl,
    downloadICS,
  } = useOpenCalls()

  const [activeFilter, setActiveFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sortBy, setSortBy] = useState('match')
  const [searchQuery, setSearchQuery] = useState('')
  const [showPreferences, setShowPreferences] = useState(false)
  const [showHidden, setShowHidden] = useState(false)
  const [showExpired, setShowExpired] = useState(false)

  const [showCustomModal, setShowCustomModal] = useState(false)
  const [editingCustom, setEditingCustom] = useState(null)
  const [deletingCustom, setDeletingCustom] = useState(null)
  const [isSavingCustom, setIsSavingCustom] = useState(false)

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = calls.filter((call) => {
      if (!showHidden && call.hidden) return false
      if (!showExpired && call.deadline) {
        const diff = daysUntil(call.deadline)
        if (diff !== null && diff < 0) return false
      }
      if (activeFilter === 'recommended' && call.score < 60) return false
      if (activeFilter === 'bookmarked' && !call.bookmarked) return false
      if (activeFilter === 'applied' && !call.applied) return false
      if (typeFilter !== 'all' && call.type !== typeFilter) return false
      if (!q) return true
      return (
        (call.title || '').toLowerCase().includes(q) ||
        (call.organization || '').toLowerCase().includes(q) ||
        (call.location || '').toLowerCase().includes(q) ||
        (call.theme || '').toLowerCase().includes(q) ||
        (call.mediums || []).some((m) => m.toLowerCase().includes(q))
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'deadline') {
        if (!a.deadline && !b.deadline) return b.score - a.score
        if (!a.deadline) return 1
        if (!b.deadline) return -1
        return a.deadline.localeCompare(b.deadline)
      }
      if (sortBy === 'fee') return (a.entryFee ?? 9999) - (b.entryFee ?? 9999)
      return b.score - a.score
    })
  }, [calls, showHidden, showExpired, activeFilter, typeFilter, searchQuery, sortBy])

  const stats = useMemo(() => ({
    bookmarked: calls.filter((c) => c.bookmarked).length,
    hidden: calls.filter((c) => c.hidden).length,
  }), [calls])

  const handleSaveCustom = async (data) => {
    setIsSavingCustom(true)
    try {
      if (editingCustom) {
        await updateCustomCall(editingCustom.id, data)
        toast.success('Updated')
      } else {
        await addCustomCall(data)
        toast.success('Added open call')
      }
      setShowCustomModal(false)
      setEditingCustom(null)
    } catch {
      toast.error('Could not save open call')
    } finally {
      setIsSavingCustom(false)
    }
  }

  const handleConfirmDeleteCustom = async () => {
    if (!deletingCustom) return
    try {
      await deleteCustomCall(deletingCustom.id)
      toast.success('Deleted')
      setDeletingCustom(null)
    } catch {
      toast.error('Could not delete open call')
    }
  }

  const toggleMedium = async (medium) => {
    const current = preferences.mediums || []
    const next = current.includes(medium) ? current.filter((m) => m !== medium) : [...current, medium]
    try {
      await updatePreferences({ mediums: next })
    } catch {
      toast.error('Could not update preferences')
    }
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-header__title">Open Calls</h1>
        <div className="page-header__actions">
          <button type="button" className="btn" onClick={() => setShowPreferences((v) => !v)}>
            {showPreferences ? 'Hide preferences' : 'Preferences'}
          </button>
          <button type="button" className="btn" onClick={fetchOpenCalls} disabled={loading}>
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingCustom(null)
              setShowCustomModal(true)
            }}
          >
            Add call
          </button>
        </div>
      </header>

      {showPreferences && (
        <section className="panel-drawer">
          <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-4)' }}>Match preferences</h3>
          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Location</label>
              <LocationInput value={preferences.location || ''} onChange={(val) => updatePreferences({ location: val })} placeholder="e.g., Chicago, IL" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pref-stage">Career stage</label>
              <select id="pref-stage" className="form-select" value={preferences.careerStage || ''} onChange={(e) => updatePreferences({ careerStage: e.target.value })}>
                <option value="">Any stage</option>
                <option value="emerging">Emerging</option>
                <option value="mid-career">Mid-career</option>
                <option value="established">Established</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pref-fee">Max fee ($)</label>
              <input
                id="pref-fee"
                type="number"
                min="0"
                className="form-input"
                placeholder="Any fee"
                value={preferences.maxEntryFee ?? ''}
                onChange={(e) => updatePreferences({ maxEntryFee: e.target.value === '' ? null : Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-checkbox-label">
              <input type="checkbox" checked={Boolean(preferences.preferNoFee)} onChange={(e) => updatePreferences({ preferNoFee: e.target.checked })} />
              Prioritize free / no-fee calls
            </label>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Mediums</label>
            <div className="medium-chip-grid">
              {MEDIUM_OPTIONS.map((m) => (
                <button key={m} type="button" className={`medium-chip ${(preferences.mediums || []).includes(m) ? 'selected' : ''}`} onClick={() => toggleMedium(m)}>
                  {m}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="toolbar">
        <div className="tabs" role="tablist">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={activeFilter === f.key}
              className={`tab ${activeFilter === f.key ? 'active' : ''}`}
              onClick={() => setActiveFilter(f.key)}
            >
              {f.label}
              {f.key === 'bookmarked' && stats.bookmarked > 0 && (
                <span className="tab__count">{stats.bookmarked}</span>
              )}
            </button>
          ))}
        </div>

        <div className="toolbar__group">
          <div className="search-field">
            <Search size={14} className="search-field__icon" />
            <input type="search" className="search-field__input" placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <select className="toolbar__select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by type">
            <option value="all">All types</option>
            <option value="exhibition">Exhibitions</option>
            <option value="residency">Residencies</option>
            <option value="grant">Grants</option>
            <option value="fellowship">Fellowships</option>
            <option value="commission">Commissions</option>
          </select>
          <select className="toolbar__select" value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort calls">
            <option value="match">Best match</option>
            <option value="deadline">Deadline</option>
            <option value="fee">Lowest fee</option>
          </select>
        </div>
      </div>

      {(stats.hidden > 0 || calls.some((c) => c.deadline && daysUntil(c.deadline) < 0)) && (
        <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-5)', fontSize: 'var(--text-xs)' }}>
          {stats.hidden > 0 && (
            <label className="form-checkbox-label">
              <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
              Show hidden ({stats.hidden})
            </label>
          )}
          <label className="form-checkbox-label">
            <input type="checkbox" checked={showExpired} onChange={(e) => setShowExpired(e.target.checked)} />
            Show closed
          </label>
        </div>
      )}

      {loading ? (
        <div className="loading-state">
          <div className="loading-spinner" />
        </div>
      ) : filteredCalls.length === 0 ? (
        <div className="empty-state">
          <h3>No open calls found</h3>
          <button type="button" className="btn" onClick={() => { setActiveFilter('all'); setTypeFilter('all'); setSearchQuery('') }}>
            Reset filters
          </button>
        </div>
      ) : (
        <div className="calls-grid">
          {filteredCalls.map((call) => (
            <CallCard
              key={call.id}
              call={call}
              onBookmark={toggleBookmark}
              onApply={markApplied}
              onHide={toggleHidden}
              onUpdateStatus={updateApplicationStatus}
              onUpdateChecklist={updateChecklist}
              onUpdateNotes={updateCallNotes}
              onAddToGoogleCalendar={getGoogleCalendarUrl}
              onDownloadICS={downloadICS}
              onEditCustom={(c) => { setEditingCustom(c); setShowCustomModal(true) }}
              onDeleteCustom={setDeletingCustom}
            />
          ))}
        </div>
      )}

      <footer className="sources-footer">
        <span>Directories</span>
        <div className="sources-links">
          {Object.values(DATA_SOURCES).map((source) => (
            <a key={source.name} href={source.url} target="_blank" rel="noopener noreferrer">
              {source.name}
            </a>
          ))}
        </div>
      </footer>

      {showCustomModal && (
        <CustomCallModal
          call={editingCustom}
          isSaving={isSavingCustom}
          onSave={handleSaveCustom}
          onClose={() => { setShowCustomModal(false); setEditingCustom(null) }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingCustom)}
        title={`Delete "${deletingCustom?.title || 'open call'}"?`}
        message="This permanently removes your custom open call."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDeleteCustom}
        onCancel={() => setDeletingCustom(null)}
      />
    </div>
  )
}

export default OpenCallsFinder
