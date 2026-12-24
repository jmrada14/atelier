import { useState, useMemo } from 'react'
import { Search, LayoutGrid, List, X } from 'lucide-react'
import { useCollectors } from '../context/CollectorContext'
import { useToast } from '../context/ToastContext'
import { getContactStatus } from '../utils/dateUtils'
import { parseCSV, generateCSV, downloadCSV } from '../utils/csv'
import ConfirmDialog from '../components/ConfirmDialog'
import LocationInput from '../components/LocationInput'

const CATEGORY_LABELS = {
  collector: 'Collector',
  gallery: 'Gallery',
  curator: 'Curator',
  press: 'Press',
  other: 'Other',
}

function Collectors() {
  const {
    collectors,
    addCollector,
    updateCollector,
    deleteCollector,
    markContacted,
  } = useCollectors()
  const toast = useToast()

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [deletingContact, setDeletingContact] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    location: '',
    website: '',
    instagram: '',
    notes: '',
    category: 'collector',
  })

  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState('grid')

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      company: '',
      location: '',
      website: '',
      instagram: '',
      notes: '',
      category: 'collector',
    })
    setShowForm(false)
    setEditingId(null)
  }

  const startEdit = (collector) => {
    setFormData({
      name: collector.name || '',
      email: collector.email || '',
      phone: collector.phone || '',
      company: collector.company || '',
      location: collector.location || '',
      website: collector.website || '',
      instagram: collector.instagram || '',
      notes: collector.notes || '',
      category: collector.category || 'collector',
    })
    setEditingId(collector.id)
    setShowForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) return
    setIsSaving(true)
    try {
      if (editingId) {
        await updateCollector(editingId, formData)
        toast.success('Contact updated')
      } else {
        await addCollector(formData)
        toast.success('Contact added')
      }
      resetForm()
    } catch {
      toast.error('Could not save contact')
    } finally {
      setIsSaving(false)
    }
  }

  const handleMarkContacted = async (collector) => {
    try {
      await markContacted(collector.id)
      toast.success(`Marked ${collector.name} as contacted`)
    } catch {
      toast.error('Could not update contact')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingContact) return
    try {
      await deleteCollector(deletingContact.id)
      toast.success('Contact removed')
      setDeletingContact(null)
    } catch {
      toast.error('Could not remove contact')
    }
  }

  const filteredCollectors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return collectors.filter((c) => {
      const matchesSearch =
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.company || '').toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q) ||
        (c.notes || '').toLowerCase().includes(q)

      if (!matchesSearch) return false
      if (filter === 'all') return true
      if (filter === 'due') return getContactStatus(c.lastContactedAt).urgent
      return c.category === filter
    })
  }, [collectors, searchTerm, filter])

  const exportContacts = () => {
    const csv = generateCSV(
      ['Name', 'Email', 'Phone', 'Category', 'Company', 'Location', 'Website', 'Instagram', 'Last Contacted', 'Notes'],
      collectors.map((c) => [
        c.name || '',
        c.email || '',
        c.phone || '',
        c.category || 'collector',
        c.company || '',
        c.location || '',
        c.website || '',
        c.instagram || '',
        c.lastContactedAt ? new Date(c.lastContactedAt).toISOString().split('T')[0] : '',
        c.notes || '',
      ])
    )
    downloadCSV('atelier-contacts.csv', csv)
    toast.success(`Exported ${collectors.length} contacts`)
  }

  const importContacts = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (event) => {
      const rows = parseCSV(String(event.target?.result || ''))
      if (rows.length < 2) {
        toast.error('CSV file has no contact rows to import.')
        return
      }
      const headers = rows[0].map((h) => h.trim().toLowerCase())
      const idx = (name, fallback) => {
        const i = headers.indexOf(name)
        return i !== -1 ? i : fallback
      }
      const nameIdx = idx('name', 0)
      const emailIdx = idx('email', 1)
      const phoneIdx = idx('phone', 2)
      const catIdx = idx('category', 3)
      const companyIdx = headers.indexOf('company')
      const locIdx = headers.indexOf('location')
      const webIdx = headers.indexOf('website')
      const igIdx = headers.indexOf('instagram')
      const notesIdx = headers.indexOf('notes')

      const existingEmails = new Set(
        collectors.map((c) => (c.email || '').trim().toLowerCase()).filter(Boolean)
      )

      let imported = 0
      let skipped = 0

      for (const row of rows.slice(1)) {
        const name = (row[nameIdx] || '').trim()
        const email = (row[emailIdx] || '').trim()
        if (!name && !email) { skipped++; continue }
        if (email && existingEmails.has(email.toLowerCase())) { skipped++; continue }
        try {
          await addCollector({
            name: name || email,
            email,
            phone: (row[phoneIdx] || '').trim(),
            category: (row[catIdx] || 'collector').trim().toLowerCase(),
            company: companyIdx !== -1 ? (row[companyIdx] || '').trim() : '',
            location: locIdx !== -1 ? (row[locIdx] || '').trim() : '',
            website: webIdx !== -1 ? (row[webIdx] || '').trim() : '',
            instagram: igIdx !== -1 ? (row[igIdx] || '').trim() : '',
            notes: notesIdx !== -1 ? (row[notesIdx] || '').trim() : '',
          })
          if (email) existingEmails.add(email.toLowerCase())
          imported++
        } catch {
          skipped++
        }
      }

      toast.success(`Imported ${imported}${skipped ? ` (${skipped} skipped)` : ''}`)
    }
    reader.readAsText(file)
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-header__title">Collectors & Contacts</h1>
        <div className="page-header__actions">
          <label className="btn" style={{ cursor: 'pointer' }}>
            Import CSV
            <input type="file" accept=".csv" onChange={importContacts} hidden />
          </label>
          {collectors.length > 0 && (
            <button type="button" className="btn" onClick={exportContacts}>
              Export CSV
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            Add contact
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="toolbar__group">
          <div className="search-field">
            <Search size={14} className="search-field__icon" />
            <input
              type="search"
              className="search-field__input"
              placeholder="Search name, email, gallery..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="toolbar__select"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter contacts"
          >
            <option value="all">All ({collectors.length})</option>
            <option value="due">Due for outreach</option>
            <option value="collector">Collectors</option>
            <option value="gallery">Galleries</option>
            <option value="curator">Curators</option>
            <option value="press">Press</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="view-switch" role="group" aria-label="View mode">
          <button
            type="button"
            className={`view-switch__btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
          >
            <LayoutGrid size={14} />
          </button>
          <button
            type="button"
            className={`view-switch__btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            aria-label="Table view"
          >
            <List size={14} />
          </button>
        </div>
      </div>

      {filteredCollectors.length === 0 ? (
        <div className="empty-state">
          <h3>{collectors.length === 0 ? 'No contacts yet' : 'No matching contacts'}</h3>
          {collectors.length === 0 && (
            <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
              Add contact
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="contacts-grid">
          {filteredCollectors.map((collector) => {
            const contactStatus = getContactStatus(collector.lastContactedAt)
            return (
              <article key={collector.id} className="contact-card">
                <div className="contact-card__top">
                  <span className="tag">{CATEGORY_LABELS[collector.category] || 'Contact'}</span>
                  <span className={`status-inline ${contactStatus.urgent ? 'soon' : 'good'}`}>
                    <span className={`status-dot ${contactStatus.urgent ? 'in-progress' : 'completed'}`} />
                    {contactStatus.urgent ? 'Needs outreach' : contactStatus.label}
                  </span>
                </div>

                <div>
                  <h3 className="contact-card__name">{collector.name}</h3>
                  {collector.company && <p className="contact-card__company">{collector.company}</p>}
                </div>

                <div className="contact-card__info">
                  {collector.email && (
                    <a href={`mailto:${collector.email}`} className="contact-card__link">{collector.email}</a>
                  )}
                  {collector.phone && <span>{collector.phone}</span>}
                  {collector.location && <span>{collector.location}</span>}
                  {collector.website && (
                    <a
                      href={collector.website.startsWith('http') ? collector.website : `https://${collector.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="contact-card__link"
                    >
                      {collector.website.replace(/^https?:\/\//, '')}
                    </a>
                  )}
                  {collector.instagram && <span>@{collector.instagram.replace(/^@/, '')}</span>}
                </div>

                {collector.notes && <p className="contact-card__notes">{collector.notes}</p>}

                <div className="contact-card__actions">
                  <button type="button" className="btn-text" onClick={() => handleMarkContacted(collector)}>
                    Mark contacted
                  </button>
                  <button type="button" className="btn-text" onClick={() => startEdit(collector)}>Edit</button>
                  <button
                    type="button"
                    className="btn-text danger"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => setDeletingContact(collector)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Email</th>
                <th>Location</th>
                <th>Last contacted</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCollectors.map((c) => {
                const status = getContactStatus(c.lastContactedAt)
                return (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-md)' }}>{c.name}</div>
                      {c.company && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>{c.company}</div>}
                    </td>
                    <td><span className="tag">{CATEGORY_LABELS[c.category] || 'Contact'}</span></td>
                    <td>{c.email ? <a href={`mailto:${c.email}`} className="contact-card__link">{c.email}</a> : '—'}</td>
                    <td>{c.location || '—'}</td>
                    <td>
                      <span className={`status-inline ${status.urgent ? 'soon' : 'good'}`}>
                        <span className={`status-dot ${status.urgent ? 'in-progress' : 'completed'}`} />
                        {status.label}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'inline-flex', gap: 'var(--space-3)' }}>
                        <button type="button" className="btn-text" onClick={() => handleMarkContacted(c)}>Contacted</button>
                        <button type="button" className="btn-text" onClick={() => startEdit(c)}>Edit</button>
                        <button type="button" className="btn-text danger" onClick={() => setDeletingContact(c)}>Delete</button>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && !isSaving && resetForm()}
        >
          <div className="modal modal-wide">
            <header className="modal-header">
              <h2 className="modal-title">{editingId ? 'Edit contact' : 'Add contact'}</h2>
              <button type="button" className="modal-close" onClick={resetForm} disabled={isSaving} aria-label="Close">
                <X size={16} />
              </button>
            </header>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="c-name">Name</label>
                  <input id="c-name" className="form-input" value={formData.name} onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))} required autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="c-cat">Category</label>
                  <select id="c-cat" className="form-select" value={formData.category} onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}>
                    <option value="collector">Collector</option>
                    <option value="gallery">Gallery</option>
                    <option value="curator">Curator</option>
                    <option value="press">Press</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="c-email">Email</label>
                  <input id="c-email" type="email" className="form-input" value={formData.email} onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="c-phone">Phone</label>
                  <input id="c-phone" type="tel" className="form-input" value={formData.phone} onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="c-company">Gallery / organization</label>
                  <input id="c-company" className="form-input" value={formData.company} onChange={(e) => setFormData((p) => ({ ...p, company: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <LocationInput value={formData.location} onChange={(val) => setFormData((p) => ({ ...p, location: val }))} placeholder="City, Country" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="c-web">Website</label>
                  <input id="c-web" type="text" className="form-input" value={formData.website} onChange={(e) => setFormData((p) => ({ ...p, website: e.target.value }))} placeholder="https://..." />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="c-ig">Instagram</label>
                  <input id="c-ig" className="form-input" value={formData.instagram} onChange={(e) => setFormData((p) => ({ ...p, instagram: e.target.value }))} placeholder="@handle" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="c-notes">Notes</label>
                <textarea id="c-notes" className="form-textarea" rows={3} value={formData.notes} onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={resetForm} disabled={isSaving}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSaving}>
                  {isSaving ? 'Saving...' : editingId ? 'Save changes' : 'Add contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingContact)}
        title={`Remove ${deletingContact?.name || 'contact'}?`}
        message="This removes the contact from your network list."
        confirmLabel="Remove"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingContact(null)}
      />
    </div>
  )
}

export default Collectors
