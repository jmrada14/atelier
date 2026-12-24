import { useState, useEffect } from 'react'
import { X, Check } from 'lucide-react'
import LocationInput from './LocationInput'

function MoveToInventoryModal({ piece, onConfirm, onClose, isSaving = false }) {
  const images = (piece?.images || []).filter((img) => img.url)
  const [selectedImageId, setSelectedImageId] = useState(
    images.length > 0 ? images[images.length - 1].id : null
  )
  const [formData, setFormData] = useState({
    title: '',
    medium: '',
    dimensions: '',
    yearCompleted: new Date().getFullYear(),
    price: '',
    status: 'available',
    location: 'Studio',
    notes: '',
  })

  useEffect(() => {
    if (!piece) return
    const pieceNotes = (piece.notes || []).map((n) => n.text).join('\n')
    setFormData({
      title: piece.title || '',
      medium: piece.medium || '',
      dimensions: piece.dimensions || '',
      yearCompleted: new Date().getFullYear(),
      price: '',
      status: 'available',
      location: 'Studio',
      notes: pieceNotes,
    })
    const validImages = (piece.images || []).filter((img) => img.url)
    setSelectedImageId(validImages.length > 0 ? validImages[validImages.length - 1].id : null)
  }, [piece])

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !isSaving) onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose, isSaving])

  const handleSubmit = (e) => {
    e.preventDefault()
    const selectedImage = images.find((img) => img.id === selectedImageId) || null
    onConfirm({
      title: formData.title.trim(),
      medium: formData.medium.trim(),
      dimensions: formData.dimensions.trim() || undefined,
      yearCompleted: formData.yearCompleted ? Number(formData.yearCompleted) : new Date().getFullYear(),
      price: formData.price === '' ? undefined : Number(formData.price),
      status: formData.status,
      location: formData.location.trim() || 'Studio',
      notes: formData.notes.trim() || undefined,
      storageId: selectedImage?.storageId || undefined,
      thumbnailUrl: !selectedImage?.storageId ? selectedImage?.url || undefined : undefined,
      highResUrl: !selectedImage?.storageId ? selectedImage?.url || undefined : undefined,
    })
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-inventory-title"
      onClick={(e) => e.target === e.currentTarget && !isSaving && onClose()}
    >
      <div className="modal">
        <header className="modal-header">
          <div>
            <h2 className="modal-title" id="move-inventory-title">Move to inventory</h2>
            <p className="modal-subtitle">
              Catalog this finished piece with pricing, location, and its final photograph.
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} disabled={isSaving} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="move-title">Title</label>
            <input
              id="move-title"
              type="text"
              className="form-input"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="move-medium">Medium</label>
              <input
                id="move-medium"
                type="text"
                className="form-input"
                value={formData.medium}
                onChange={(e) => setFormData((prev) => ({ ...prev, medium: e.target.value }))}
                placeholder="e.g., Oil on canvas"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="move-dimensions">Dimensions</label>
              <input
                id="move-dimensions"
                type="text"
                className="form-input"
                value={formData.dimensions}
                onChange={(e) => setFormData((prev) => ({ ...prev, dimensions: e.target.value }))}
                placeholder="e.g., 24 × 30 in"
              />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label" htmlFor="move-year">Year</label>
              <input
                id="move-year"
                type="number"
                className="form-input"
                min="1900"
                max={new Date().getFullYear() + 1}
                value={formData.yearCompleted}
                onChange={(e) => setFormData((prev) => ({ ...prev, yearCompleted: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="move-price">Price ($)</label>
              <input
                id="move-price"
                type="number"
                className="form-input"
                min="0"
                placeholder="Optional"
                value={formData.price}
                onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="move-status">Status</label>
              <select
                id="move-status"
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="available">Available</option>
                <option value="consignment">On consignment</option>
                <option value="exhibited">Exhibited</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Location</label>
            <LocationInput
              value={formData.location}
              onChange={(value) => setFormData((prev) => ({ ...prev, location: value }))}
              placeholder="e.g., Studio, Flat file B, Gallery"
            />
          </div>

          {images.length > 0 && (
            <div className="form-group">
              <label className="form-label">Choose final photograph</label>
              <div className="preview-grid">
                {images.map((img) => {
                  const selected = img.id === selectedImageId
                  return (
                    <button
                      key={img.id}
                      type="button"
                      className="preview-item"
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--border)',
                        borderWidth: selected ? 2 : 1,
                        padding: 0,
                        cursor: 'pointer',
                      }}
                      onClick={() => setSelectedImageId(img.id)}
                      aria-label={selected ? 'Selected photograph' : 'Select photograph'}
                    >
                      <img src={img.url} alt="Progress option" />
                    </button>
                  )
                })}
                <button
                  type="button"
                  className="preview-item"
                  style={{
                    borderColor: selectedImageId === null ? 'var(--accent)' : 'var(--border)',
                    borderWidth: selectedImageId === null ? 2 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--ink-muted)',
                    background: 'var(--surface-subtle)',
                    cursor: 'pointer',
                  }}
                  onClick={() => setSelectedImageId(null)}
                >
                  No photo
                </button>
              </div>
              <p className="form-hint">
                Selected stored photos are moved directly without losing image quality.
              </p>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="move-notes">Notes</label>
            <textarea
              id="move-notes"
              className="form-textarea"
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              <Check size={15} />
              {isSaving ? 'Moving...' : 'Add to inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default MoveToInventoryModal
