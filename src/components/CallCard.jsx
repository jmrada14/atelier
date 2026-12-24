import { useState, useEffect, useRef } from 'react'
import { Bookmark, CalendarPlus, ExternalLink, EyeOff, Eye, ChevronDown } from 'lucide-react'
import { formatDeadlineInfo } from '../utils/dateUtils'
import { APPLICATION_STATUSES } from '../hooks/useOpenCalls'

const TYPE_LABELS = {
  exhibition: 'Exhibition',
  residency: 'Residency',
  grant: 'Grant',
  fellowship: 'Fellowship',
  commission: 'Commission',
}

const DEFAULT_CHECKLIST = [
  { id: 'images', label: 'Artwork images prepared', checked: false },
  { id: 'statement', label: 'Artist statement updated', checked: false },
  { id: 'cv', label: 'CV / Resume ready', checked: false },
  { id: 'bio', label: 'Short bio written', checked: false },
  { id: 'description', label: 'Artwork descriptions complete', checked: false },
  { id: 'fee', label: 'Entry fee handled', checked: false },
]

function CallCard({
  call,
  onBookmark,
  onApply,
  onHide,
  onUpdateStatus,
  onUpdateChecklist,
  onUpdateNotes,
  onAddToGoogleCalendar,
  onDownloadICS,
  onEditCustom,
  onDeleteCustom,
}) {
  const [expanded, setExpanded] = useState(false)
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [showCalendarMenu, setShowCalendarMenu] = useState(false)
  const [showChecklist, setShowChecklist] = useState(false)
  const [notesDraft, setNotesDraft] = useState(call.notes || '')

  const statusRef = useRef(null)
  const calendarRef = useRef(null)

  useEffect(() => { setNotesDraft(call.notes || '') }, [call.notes])

  useEffect(() => {
    if (!showStatusMenu && !showCalendarMenu) return
    const handleClick = (e) => {
      if (statusRef.current && !statusRef.current.contains(e.target)) setShowStatusMenu(false)
      if (calendarRef.current && !calendarRef.current.contains(e.target)) setShowCalendarMenu(false)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setShowStatusMenu(false)
        setShowCalendarMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      window.removeEventListener('keydown', handleKey)
    }
  }, [showStatusMenu, showCalendarMenu])

  const deadlineInfo = call.deadline ? formatDeadlineInfo(call.deadline) : null
  const isClosed = Boolean(deadlineInfo?.isClosed)
  const checklist = call.checklist?.length > 0 ? call.checklist : DEFAULT_CHECKLIST
  const checkedCount = checklist.filter((i) => i.checked).length
  const statusInfo = APPLICATION_STATUSES.find((s) => s.value === call.applicationStatus)

  const toggleCheckItem = (id) => {
    const next = checklist.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    onUpdateChecklist?.(call.id, next)
  }

  return (
    <article className={`call-card ${isClosed ? 'closed' : ''}`}>
      <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <div className="call-card__tags">
          <span className="tag">{TYPE_LABELS[call.type] || 'Exhibition'}</span>
          {call.featured && <span className="tag">Featured</span>}
          {call.isCustom && <span className="tag">Custom</span>}
          {call.recommendation === 'highly-recommended' && (
            <span className="status-inline good">
              <span className="status-dot completed" />
              Strong match
            </span>
          )}
        </div>
        <h3 className="call-card__title">{call.title}</h3>
        <p className="call-card__org">
          {call.organization}
          {call.source && !call.isCustom ? ` — ${call.source}` : ''}
        </p>
      </header>

      <div className="call-card__meta">
        <span>{call.location || 'Various'}</span>
        <span className={`call-card__meta-item ${deadlineInfo?.urgency || ''}`}>
          {deadlineInfo ? (isClosed ? 'Closed' : deadlineInfo.label) : 'Rolling'}
        </span>
        <span>{call.entryFee === 0 ? 'Free' : call.entryFee != null ? `$${call.entryFee}` : 'Fee varies'}</span>
      </div>

      {call.score !== undefined && (
        <div className="score-bar-wrap">
          <div className="score-bar">
            <div className={`score-bar__fill ${call.score >= 75 ? 'high' : ''}`} style={{ width: `${call.score}%` }} />
          </div>
          <span className="score-bar__label">{call.score}%</span>
        </div>
      )}

      {expanded && (
        <div className="call-card__details">
          {call.description && <p>{call.description}</p>}
          {call.mediums?.length > 0 && <div><strong>Mediums:</strong> {call.mediums.join(', ')}</div>}
          {call.theme && <div><strong>Theme:</strong> {call.theme}</div>}
          {call.eligibility && <div><strong>Eligibility:</strong> {call.eligibility}</div>}
          {call.prizes && <div><strong>Awards:</strong> {call.prizes}</div>}
          <div className="form-group" style={{ marginBottom: 0, marginTop: 'var(--space-1)' }}>
            <label className="form-label" htmlFor={`note-${call.id}`}>Notes</label>
            <textarea
              id={`note-${call.id}`}
              className="form-textarea"
              rows={2}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={() => {
                if (notesDraft !== (call.notes || '')) onUpdateNotes?.(call.id, notesDraft)
              }}
              placeholder="Pieces to submit, framing notes..."
            />
          </div>
        </div>
      )}

      {call.applied && (
        <div className="call-card__app-panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
            <div className="popover-wrap" ref={statusRef}>
              <button type="button" className="btn btn-sm" onClick={() => setShowStatusMenu((v) => !v)}>
                <span className="status-dot" style={{ background: statusInfo?.color || '#6E6E6A' }} />
                {statusInfo?.label || 'Preparing'}
                <ChevronDown size={11} />
              </button>
              {showStatusMenu && (
                <div className="popover-menu down" role="menu">
                  {APPLICATION_STATUSES.map((st) => (
                    <button
                      key={st.value}
                      type="button"
                      className="popover-menu__item"
                      onClick={() => { onUpdateStatus?.(call.id, st.value); setShowStatusMenu(false) }}
                    >
                      <span className="status-dot" style={{ background: st.color }} />
                      {st.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button type="button" className="btn-text" onClick={() => setShowChecklist((v) => !v)}>
              Checklist {checkedCount}/{checklist.length}
            </button>
          </div>
          {showChecklist && (
            <div className="call-card__checklist">
              {checklist.map((item) => (
                <label key={item.id} className="form-checkbox-label">
                  <input type="checkbox" checked={item.checked} onChange={() => toggleCheckItem(item.id)} />
                  <span style={{ textDecoration: item.checked ? 'line-through' : 'none', opacity: item.checked ? 0.6 : 1 }}>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="call-card__actions">
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={() => onBookmark(call.id)}
          aria-label={call.bookmarked ? 'Remove bookmark' : 'Bookmark'}
          style={call.bookmarked ? { color: 'var(--ink)' } : undefined}
        >
          <Bookmark size={14} fill={call.bookmarked ? 'currentColor' : 'none'} />
        </button>

        {call.deadline && !isClosed && (
          <div className="popover-wrap" ref={calendarRef}>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => setShowCalendarMenu((v) => !v)}
              aria-label="Add deadline to calendar"
            >
              <CalendarPlus size={14} />
            </button>
            {showCalendarMenu && (
              <div className="popover-menu" role="menu">
                <a
                  href={onAddToGoogleCalendar?.(call)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="popover-menu__item"
                  onClick={() => setShowCalendarMenu(false)}
                >
                  Google Calendar
                </a>
                <button
                  type="button"
                  className="popover-menu__item"
                  onClick={() => { onDownloadICS?.(call); setShowCalendarMenu(false) }}
                >
                  Download .ics
                </button>
              </div>
            )}
          </div>
        )}

        <button type="button" className="btn-text" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Less' : 'Details'}
        </button>

        {call.isCustom && (
          <>
            <button type="button" className="btn-text" onClick={() => onEditCustom?.(call)}>Edit</button>
            <button type="button" className="btn-text danger" onClick={() => onDeleteCustom?.(call)}>Delete</button>
          </>
        )}

        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={() => onHide(call.id)}
          aria-label={call.hidden ? 'Restore call' : 'Hide call'}
          style={{ marginLeft: 'auto' }}
        >
          {call.hidden ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>

        {call.url && !isClosed && (
          <a
            href={call.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
            onClick={() => { if (!call.applied) onApply?.(call.id) }}
          >
            {call.applied ? 'Open' : 'Apply'}
            <ExternalLink size={11} />
          </a>
        )}
      </div>
    </article>
  )
}

export default CallCard
