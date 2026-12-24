import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import LocationInput from './LocationInput'

function CustomCallModal({ call, onSave, onClose, isSaving = false }) {
  const [formData, setFormData] = useState({
    title: '',
    organization: '',
    type: 'exhibition',
    location: '',
    deadline: '',
    entryFee: '',
    mediumsText: '',
    theme: '',
    eligibility: '',
    prizes: '',
    url: '',
    description: '',
  })

  useEffect(() => {
    if (call) {
      setFormData({
        title: call.title || '',
        organization: call.organization || '',
        type: call.type || 'exhibition',
        location: call.location || '',
        deadline: call.deadline || '',
        entryFee: call.entryFee != null ? String(call.entryFee) : '',
        mediumsText: (call.mediums || []).join(', '),
        theme: call.theme || '',
        eligibility: call.eligibility || '',
        prizes: call.prizes || '',
        url: call.url || '',
        description: call.description || '',
      })
    }
  }, [call])

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && !isSaving) onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose, isSaving])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.organization.trim()) return
    onSave({
      title: formData.title.trim(),
      organization: formData.organization.trim(),
      type: formData.type,
      location: formData.location.trim(),
      deadline: formData.deadline,
      entryFee: formData.entryFee === '' ? null : Number(formData.entryFee),
      mediums: formData.mediumsText.split(',').map((m) => m.trim()).filter(Boolean),
      theme: formData.theme.trim(),
      eligibility: formData.eligibility.trim(),
      prizes: formData.prizes.trim(),
      url: formData.url.trim(),
      description: formData.description.trim(),
    })
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && !isSaving && onClose()}
    >
      <div className="modal modal-wide">
        <header className="modal-header">
          <h2 className="modal-title">{call ? 'Edit open call' : 'Add custom open call'}</h2>
          <button type="button" className="modal-close" onClick={onClose} disabled={isSaving} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="call-title">Title</label>
              <input
                id="call-title"
                className="form-input"
                value={formData.title}
                onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="call-org">Organization</label>
              <input
                id="call-org"
                className="form-input"
                value={formData.organization}
                onChange={(e) => setFormData((p) => ({ ...p, organization: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label" htmlFor="call-type">Type</label>
              <select
                id="call-type"
                className="form-select"
                value={formData.type}
                onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
              >
                <option value="exhibition">Exhibition</option>
                <option value="residency">Residency</option>
                <option value="grant">Grant</option>
                <option value="fellowship">Fellowship</option>
                <option value="commission">Commission</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="call-deadline">Deadline (blank = rolling)</label>
              <input
                id="call-deadline"
                type="date"
                className="form-input"
                value={formData.deadline}
                onChange={(e) => setFormData((p) => ({ ...p, deadline: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="call-fee">Entry fee ($)</label>
              <input
                id="call-fee"
                type="number"
                min="0"
                className="form-input"
                placeholder="0 for free"
                value={formData.entryFee}
                onChange={(e) => setFormData((p) => ({ ...p, entryFee: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Location</label>
              <LocationInput
                value={formData.location}
                onChange={(val) => setFormData((p) => ({ ...p, location: val }))}
                placeholder="City, Country, or Online"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="call-url">Application URL</label>
              <input
                id="call-url"
                type="url"
                className="form-input"
                placeholder="https://..."
                value={formData.url}
                onChange={(e) => setFormData((p) => ({ ...p, url: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="call-mediums">Mediums (comma separated)</label>
              <input
                id="call-mediums"
                className="form-input"
                placeholder="Painting, Sculpture, Photography"
                value={formData.mediumsText}
                onChange={(e) => setFormData((p) => ({ ...p, mediumsText: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="call-theme">Theme</label>
              <input
                id="call-theme"
                className="form-input"
                value={formData.theme}
                onChange={(e) => setFormData((p) => ({ ...p, theme: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="call-elig">Eligibility</label>
              <input
                id="call-elig"
                className="form-input"
                placeholder="e.g., All career stages"
                value={formData.eligibility}
                onChange={(e) => setFormData((p) => ({ ...p, eligibility: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="call-prizes">Awards / stipend</label>
              <input
                id="call-prizes"
                className="form-input"
                placeholder="e.g., $5,000 grant, housing"
                value={formData.prizes}
                onChange={(e) => setFormData((p) => ({ ...p, prizes: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="call-desc">Description</label>
            <textarea
              id="call-desc"
              className="form-textarea"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose} disabled={isSaving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : call ? 'Save changes' : 'Add open call'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CustomCallModal
