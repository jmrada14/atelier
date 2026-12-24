import { useState, useMemo } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'
import { useCollectors } from '../context/CollectorContext'
import { useToast } from '../context/ToastContext'
import { formatDate } from '../utils/dateUtils'
import ConfirmDialog from '../components/ConfirmDialog'

const TEMPLATES = {
  studioUpdate: {
    name: 'Studio update',
    subject: 'News from the studio',
    body: `Dear friends,

I wanted to share a few recent updates from the studio.

New work
I have been developing a new series exploring...

Exhibitions and events
Coming up, you can see my work at...

Studio visits
If you are nearby, I would be glad to welcome you for a studio visit. Reply anytime to schedule a time.

Warm regards,
[Your name]`,
  },
  exhibitionAnnouncement: {
    name: 'Exhibition announcement',
    subject: 'Invitation: upcoming exhibition',
    body: `Dear collectors and friends,

You are warmly invited to my upcoming exhibition:

[Exhibition title]
[Gallery name and address]
[Dates]
Opening reception: [Date and time]

This body of work brings together...

I hope to see you there.

Best wishes,
[Your name]`,
  },
  newWorkAvailable: {
    name: 'New work available',
    subject: 'New artwork available from the studio',
    body: `Dear collectors,

Several new pieces are now available directly from the studio.

[Insert artwork details below]

Please reply if you would like additional detail photos, framing options, or to arrange a viewing.

Best,
[Your name]`,
  },
  seasonalGreeting: {
    name: 'Seasonal note',
    subject: 'Seasonal wishes from the studio',
    body: `Dear friends,

Thank you for following and supporting my work throughout the year.

Looking back, I am especially grateful for...

In the season ahead, I am looking forward to...

With gratitude,
[Your name]`,
  },
}

function Newsletter() {
  const { sessionToken } = useAuth()
  const {
    collectors,
    newsletters,
    saveNewsletter,
    deleteNewsletter,
    markNewsletterSent,
  } = useCollectors()
  const toast = useToast()

  const artworks = useQuery(api.artworks.list, sessionToken ? { sessionToken } : 'skip') || []
  const availableArtworks = useMemo(
    () => artworks.filter((a) => !a.archived && (a.status || 'available') === 'available'),
    [artworks]
  )

  const [currentDraft, setCurrentDraft] = useState({
    id: null,
    subject: '',
    body: '',
    recipientIds: [],
    sentAt: null,
  })
  const [editorTab, setEditorTab] = useState('write')
  const [showTemplates, setShowTemplates] = useState(false)
  const [showSavedDrafts, setShowSavedDrafts] = useState(false)
  const [showArtworkPicker, setShowArtworkPicker] = useState(false)
  const [recipientSearch, setRecipientSearch] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [deletingDraft, setDeletingDraft] = useState(null)

  const applyTemplate = (key) => {
    const t = TEMPLATES[key]
    setCurrentDraft((prev) => ({ ...prev, subject: t.subject, body: t.body }))
    setShowTemplates(false)
    setEditorTab('write')
  }

  const handleSaveDraft = async () => {
    if (!currentDraft.subject.trim() && !currentDraft.body.trim()) {
      toast.info('Write a subject or message first.')
      return
    }
    setIsSaving(true)
    try {
      const saved = await saveNewsletter({
        id: currentDraft.id,
        subject: currentDraft.subject,
        body: currentDraft.body,
        recipientIds: currentDraft.recipientIds,
      })
      setCurrentDraft((prev) => ({ ...prev, id: saved.id }))
      toast.success('Draft saved')
    } catch {
      toast.error('Could not save draft')
    } finally {
      setIsSaving(false)
    }
  }

  const handleMarkSent = async () => {
    setIsSaving(true)
    try {
      let id = currentDraft.id
      if (!id) {
        const saved = await saveNewsletter({
          id: null,
          subject: currentDraft.subject || 'Untitled newsletter',
          body: currentDraft.body,
          recipientIds: currentDraft.recipientIds,
        })
        id = saved.id
      }
      await markNewsletterSent(id)
      setCurrentDraft((prev) => ({ ...prev, id, sentAt: Date.now() }))
      toast.success('Marked as sent')
    } catch {
      toast.error('Could not mark as sent')
    } finally {
      setIsSaving(false)
    }
  }

  const loadDraft = (newsletter) => {
    setCurrentDraft({
      id: newsletter.id,
      subject: newsletter.subject || '',
      body: newsletter.body || '',
      recipientIds: newsletter.recipientIds || newsletter.selectedRecipients || [],
      sentAt: newsletter.sentAt || null,
    })
    setShowSavedDrafts(false)
    setEditorTab('write')
  }

  const newDraft = () => {
    setCurrentDraft({ id: null, subject: '', body: '', recipientIds: [], sentAt: null })
    setEditorTab('write')
  }

  const toggleRecipient = (id) => {
    setCurrentDraft((prev) => ({
      ...prev,
      recipientIds: prev.recipientIds.includes(id)
        ? prev.recipientIds.filter((r) => r !== id)
        : [...prev.recipientIds, id],
    }))
  }

  const selectAll = () => {
    setCurrentDraft((prev) => ({
      ...prev,
      recipientIds: collectors.filter((c) => c.email).map((c) => c.id),
    }))
  }

  const selectByCategory = (category) => {
    const ids = collectors.filter((c) => c.category === category && c.email).map((c) => c.id)
    setCurrentDraft((prev) => ({
      ...prev,
      recipientIds: [...new Set([...prev.recipientIds, ...ids])],
    }))
  }

  const insertArtwork = (artwork) => {
    const year = artwork.yearCompleted ? ` (${artwork.yearCompleted})` : ''
    const details = [artwork.medium, artwork.dimensions].filter(Boolean).join(', ')
    const price = artwork.price != null ? `$${Number(artwork.price).toLocaleString()}` : 'Price on inquiry'
    const block = `\n${artwork.title}${year}\n${details} — ${price}\n`
    setCurrentDraft((prev) => ({ ...prev, body: `${prev.body}${block}` }))
    setShowArtworkPicker(false)
    toast.success(`Inserted "${artwork.title}"`)
  }

  const selectedCollectors = useMemo(
    () => collectors.filter((c) => currentDraft.recipientIds.includes(c.id)),
    [collectors, currentDraft.recipientIds]
  )

  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase()
    if (!q) return collectors
    return collectors.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q)
    )
  }, [collectors, recipientSearch])

  const getEmails = () => selectedCollectors.map((c) => c.email).filter(Boolean)

  const copyEmails = async () => {
    const emails = getEmails().join(', ')
    if (!emails) { toast.info('Select recipients with email addresses first.'); return }
    await navigator.clipboard.writeText(emails)
    toast.success(`Copied ${getEmails().length} emails`)
  }

  const copyNewsletter = async () => {
    await navigator.clipboard.writeText(`Subject: ${currentDraft.subject}\n\n${currentDraft.body}`)
    toast.success('Copied newsletter text')
  }

  const openInEmail = () => {
    const bcc = encodeURIComponent(getEmails().join(','))
    window.open(`mailto:?bcc=${bcc}&subject=${encodeURIComponent(currentDraft.subject)}&body=${encodeURIComponent(currentDraft.body)}`)
  }

  const handleConfirmDelete = async () => {
    if (!deletingDraft) return
    try {
      await deleteNewsletter(deletingDraft.id)
      if (currentDraft.id === deletingDraft.id) newDraft()
      toast.success('Deleted')
      setDeletingDraft(null)
    } catch {
      toast.error('Could not delete draft')
    }
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-header__title">Studio Newsletter</h1>
        <div className="page-header__actions">
          <button type="button" className="btn" onClick={newDraft}>New draft</button>
          <button type="button" className="btn btn-primary" onClick={handleSaveDraft} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save draft'}
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="toolbar__group" style={{ gap: 'var(--space-5)' }}>
          <button type="button" className="btn-text" onClick={() => setShowTemplates((v) => !v)}>Templates</button>
          <button type="button" className="btn-text" onClick={() => setShowSavedDrafts((v) => !v)}>Saved ({newsletters.length})</button>
          <button type="button" className="btn-text" onClick={() => setShowArtworkPicker((v) => !v)}>Insert artwork</button>
        </div>
        <div className="tabs">
          <button type="button" className={`tab ${editorTab === 'write' ? 'active' : ''}`} onClick={() => setEditorTab('write')}>Write</button>
          <button type="button" className={`tab ${editorTab === 'preview' ? 'active' : ''}`} onClick={() => setEditorTab('preview')}>Preview</button>
        </div>
      </div>

      {showTemplates && (
        <div className="panel-drawer">
          <h3 style={{ fontSize: 'var(--text-lg)' }}>Templates</h3>
          <div className="template-grid">
            {Object.entries(TEMPLATES).map(([key, t]) => (
              <button key={key} type="button" className="template-tile" onClick={() => applyTemplate(key)}>
                <strong>{t.name}</strong>
                <span>{t.subject}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showArtworkPicker && (
        <div className="panel-drawer">
          <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-2)' }}>Available artworks</h3>
          {availableArtworks.length === 0 ? (
            <p className="form-hint">No available artworks in inventory.</p>
          ) : (
            <div className="template-grid">
              {availableArtworks.map((art) => (
                <button key={art.id} type="button" className="template-tile" onClick={() => insertArtwork(art)}>
                  <strong>{art.title}{art.yearCompleted ? ` (${art.yearCompleted})` : ''}</strong>
                  <span>{art.medium}{art.price != null ? ` — $${art.price.toLocaleString()}` : ''}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {showSavedDrafts && (
        <div className="panel-drawer">
          <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-2)' }}>Saved newsletters</h3>
          {newsletters.length === 0 ? (
            <p className="form-hint">No saved drafts yet.</p>
          ) : (
            <div className="due-collectors-list">
              {newsletters.map((n) => (
                <div key={n.id} className="due-collector-row">
                  <span>
                    {n.subject || '(No subject)'}{' '}
                    <span className="form-hint">
                      — {n.sentAt ? `Sent ${formatDate(n.sentAt)}` : `Updated ${formatDate(n.updatedAt)}`}
                    </span>
                  </span>
                  <span style={{ display: 'inline-flex', gap: 'var(--space-3)' }}>
                    <button type="button" className="btn-text" onClick={() => loadDraft(n)}>Load</button>
                    <button type="button" className="btn-text danger" onClick={() => setDeletingDraft(n)}>Delete</button>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="newsletter-layout">
        <div>
          {currentDraft.sentAt && (
            <p className="status-inline good" style={{ marginBottom: 'var(--space-3)' }}>
              <span className="status-dot completed" />
              Sent {formatDate(currentDraft.sentAt)}
            </p>
          )}
          {editorTab === 'write' ? (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="nl-subject">Subject line</label>
                <input
                  id="nl-subject"
                  className="form-input"
                  value={currentDraft.subject}
                  onChange={(e) => setCurrentDraft((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="News from the studio"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="nl-body">Message</label>
                <textarea
                  id="nl-body"
                  className="form-textarea"
                  rows={18}
                  value={currentDraft.body}
                  onChange={(e) => setCurrentDraft((p) => ({ ...p, body: e.target.value }))}
                  placeholder="Write your update..."
                />
              </div>
            </>
          ) : (
            <div className="newsletter-preview">
              <h2 className="newsletter-preview__subject">{currentDraft.subject || '(No subject)'}</h2>
              <div className="newsletter-preview__meta">
                BCC: {selectedCollectors.length} recipient{selectedCollectors.length !== 1 ? 's' : ''}
              </div>
              <div className="newsletter-preview__body">
                {currentDraft.body || 'Start writing to preview your newsletter.'}
              </div>
            </div>
          )}
        </div>

        <aside>
          <div className="panel-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
              <h3 style={{ fontSize: 'var(--text-lg)' }}>Recipients ({selectedCollectors.length})</h3>
              {selectedCollectors.length > 0 && (
                <button type="button" className="btn-text" onClick={() => setCurrentDraft((p) => ({ ...p, recipientIds: [] }))}>Clear</button>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
              <button type="button" className="btn-text" onClick={selectAll}>All</button>
              <button type="button" className="btn-text" onClick={() => selectByCategory('collector')}>Collectors</button>
              <button type="button" className="btn-text" onClick={() => selectByCategory('gallery')}>Galleries</button>
              <button type="button" className="btn-text" onClick={() => selectByCategory('press')}>Press</button>
            </div>
            <input
              type="search"
              className="form-input"
              style={{ fontSize: 'var(--text-xs)', padding: '0.4rem 0.65rem' }}
              placeholder="Filter contacts..."
              value={recipientSearch}
              onChange={(e) => setRecipientSearch(e.target.value)}
            />
            <div className="recipient-scroll">
              {filteredRecipients.length === 0 ? (
                <p className="form-hint" style={{ padding: 'var(--space-2) 0' }}>No contacts found.</p>
              ) : (
                filteredRecipients.map((c) => (
                  <label key={c.id} className="recipient-row">
                    <input
                      type="checkbox"
                      checked={currentDraft.recipientIds.includes(c.id)}
                      onChange={() => toggleRecipient(c.id)}
                    />
                    <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-subtle)' }}>{c.category}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="panel-section" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <button type="button" className="btn btn-primary" disabled={getEmails().length === 0 || !currentDraft.subject} onClick={openInEmail}>
              Open in email app (BCC)
            </button>
            <button type="button" className="btn" disabled={getEmails().length === 0} onClick={copyEmails}>
              Copy BCC email list
            </button>
            <button type="button" className="btn" disabled={!currentDraft.body} onClick={copyNewsletter}>
              Copy newsletter text
            </button>
            <button type="button" className="btn" disabled={!currentDraft.body && !currentDraft.subject} onClick={handleMarkSent}>
              Mark as sent
            </button>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deletingDraft)}
        title="Delete saved newsletter?"
        message="This removes the draft permanently."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingDraft(null)}
      />
    </div>
  )
}

export default Newsletter
