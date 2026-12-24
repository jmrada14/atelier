import { useState, useEffect, useRef } from 'react'
import { X, ImagePlus } from 'lucide-react'
import LocationInput from './LocationInput'

function ArtworkModal({ artwork, onSave, onClose, isSaving = false }) {
  const [formData, setFormData] = useState({
    title: '',
    medium: '',
    yearCompleted: new Date().getFullYear(),
    dimensions: '',
    edition: '',
    status: 'available',
    price: '',
    soldPrice: '',
    soldDate: '',
    buyerName: '',
    location: 'Studio',
    notes: '',
  })
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)
  const objectUrlRef = useRef(null)

  useEffect(() => {
    if (artwork) {
      setFormData({
        title: artwork.title || '',
        medium: artwork.medium || '',
        yearCompleted: artwork.yearCompleted ?? new Date().getFullYear(),
        dimensions: artwork.dimensions || '',
        edition: artwork.edition || '',
        status: artwork.status || 'available',
        price: artwork.price != null ? String(artwork.price) : '',
        soldPrice: artwork.soldPrice != null ? String(artwork.soldPrice) : '',
        soldDate: artwork.soldDate || '',
        buyerName: artwork.buyerName || '',
        location: artwork.location || 'Studio',
        notes: artwork.notes || '',
      })
      setImagePreview(artwork.thumbnailUrl || '')
      setImageFile(null)
    }
  }, [artwork])

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !isSaving) onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose, isSaving])

  const selectFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const preview = URL.createObjectURL(file)
    objectUrlRef.current = preview
    setImageFile(file)
    setImagePreview(preview)
  }

  const handleRemoveImage = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    setImageFile(null)
    setImagePreview('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.medium.trim()) return

    onSave({
      id: artwork?.id,
      title: formData.title.trim(),
      medium: formData.medium.trim(),
      yearCompleted: formData.yearCompleted ? Number(formData.yearCompleted) : undefined,
      dimensions: formData.dimensions.trim() || undefined,
      edition: formData.edition.trim() || undefined,
      status: formData.status,
      price: formData.price === '' ? undefined : Number(formData.price),
      soldPrice: formData.soldPrice === '' ? undefined : Number(formData.soldPrice),
      soldDate: formData.soldDate || undefined,
      buyerName: formData.buyerName.trim() || undefined,
      location: formData.location.trim() || 'Studio',
      notes: formData.notes.trim() || undefined,
      imageFile,
    })
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artwork-modal-title"
      onClick={(e) => e.target === e.currentTarget && !isSaving && onClose()}
    >
      <div className="modal modal-wide">
        <header className="modal-header">
          <h2 className="modal-title" id="artwork-modal-title">
            {artwork ? 'Edit artwork' : 'Add artwork'}
          </h2>
          <button type="button" className="modal-close" onClick={onClose} disabled={isSaving} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Artwork photograph</label>
            {imagePreview ? (
              <div className="preview-grid" style={{ gridTemplateColumns: '140px' }}>
                <div className="preview-item">
                  <img src={imagePreview} alt="Artwork preview" />
                  <button
                    type="button"
                    className="preview-item__remove"
                    onClick={handleRemoveImage}
                    aria-label="Remove image"
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`dropzone ${isDragging ? 'dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  selectFile(e.dataTransfer.files?.[0])
                }}
              >
                <ImagePlus size={22} />
                <span className="dropzone__title">Drop artwork photo or click to upload</span>
                <span className="dropzone__hint">High-resolution JPEG, PNG, or WebP</span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                selectFile(e.target.files?.[0])
                e.target.value = ''
              }}
              style={{ display: 'none' }}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="art-title">Title</label>
              <input
                id="art-title"
                className="form-input"
                value={formData.title}
                onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Quiet Coastline II"
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="art-medium">Medium</label>
              <input
                id="art-medium"
                className="form-input"
                value={formData.medium}
                onChange={(e) => setFormData((p) => ({ ...p, medium: e.target.value }))}
                placeholder="e.g., Oil on linen"
                required
              />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label" htmlFor="art-year">Year completed</label>
              <input
                id="art-year"
                type="number"
                className="form-input"
                min="1900"
                max={new Date().getFullYear() + 1}
                value={formData.yearCompleted}
                onChange={(e) => setFormData((p) => ({ ...p, yearCompleted: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="art-dimensions">Dimensions</label>
              <input
                id="art-dimensions"
                className="form-input"
                value={formData.dimensions}
                onChange={(e) => setFormData((p) => ({ ...p, dimensions: e.target.value }))}
                placeholder="e.g., 30 × 40 in"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="art-edition">Edition</label>
              <input
                id="art-edition"
                className="form-input"
                value={formData.edition}
                onChange={(e) => setFormData((p) => ({ ...p, edition: e.target.value }))}
                placeholder="e.g., Unique, 1/10"
              />
            </div>
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label" htmlFor="art-status">Availability status</label>
              <select
                id="art-status"
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="available">Available</option>
                <option value="consignment">On consignment</option>
                <option value="exhibited">Exhibited</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="art-price">List price ($)</label>
              <input
                id="art-price"
                type="number"
                className="form-input"
                min="0"
                placeholder="Leave blank if NFS"
                value={formData.price}
                onChange={(e) => setFormData((p) => ({ ...p, price: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <LocationInput
                value={formData.location}
                onChange={(value) => setFormData((p) => ({ ...p, location: value }))}
                placeholder="Studio, Gallery, Storage"
              />
            </div>
          </div>

          {formData.status === 'sold' && (
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label" htmlFor="art-sold-price">Sold price ($)</label>
                <input
                  id="art-sold-price"
                  type="number"
                  className="form-input"
                  min="0"
                  value={formData.soldPrice}
                  onChange={(e) => setFormData((p) => ({ ...p, soldPrice: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="art-sold-date">Sale date</label>
                <input
                  id="art-sold-date"
                  type="date"
                  className="form-input"
                  value={formData.soldDate}
                  onChange={(e) => setFormData((p) => ({ ...p, soldDate: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="art-buyer">Buyer / Collector</label>
                <input
                  id="art-buyer"
                  className="form-input"
                  value={formData.buyerName}
                  onChange={(e) => setFormData((p) => ({ ...p, buyerName: e.target.value }))}
                  placeholder="Private collection"
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="art-notes">Provenance & notes</label>
            <textarea
              id="art-notes"
              className="form-textarea"
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Framing details, exhibition history, certificate notes..."
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : artwork ? 'Save changes' : 'Add to inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ArtworkModal
