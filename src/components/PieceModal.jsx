import { useState, useEffect, useRef } from 'react'
import { X, Plus, ImagePlus } from 'lucide-react'

const PIECE_TYPES = [
  { value: 'commission', label: 'Commission', dotClass: 'urgent' },
  { value: 'gallery', label: 'Gallery piece', dotClass: 'not-started' },
  { value: 'exploration', label: 'Exploration', dotClass: 'in-progress' },
]

const STATUS_OPTIONS = [
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
]

function PieceModal({ piece, onSave, onClose, isSaving = false }) {
  const [formData, setFormData] = useState({
    title: '',
    medium: '',
    dimensions: '',
    deadline: '',
    status: 'not-started',
    type: 'gallery',
    notes: [],
  })
  const [noteInputs, setNoteInputs] = useState([''])
  const [imageInputs, setImageInputs] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)
  const createdUrlsRef = useRef([])

  useEffect(() => {
    if (piece) {
      setFormData({
        title: piece.title || '',
        medium: piece.medium || '',
        dimensions: piece.dimensions || '',
        deadline: piece.deadline || '',
        status: piece.status || 'not-started',
        type: piece.type || 'gallery',
        notes: piece.notes || [],
      })
      setNoteInputs(piece.notes?.length > 0 ? piece.notes.map((n) => n.text) : [''])
      setImageInputs(piece.images || [])
    }
  }, [piece])

  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      createdUrlsRef.current = []
    }
  }, [])

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !isSaving) onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose, isSaving])

  const appendFiles = (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) return
    const next = files.map((file) => {
      const url = URL.createObjectURL(file)
      createdUrlsRef.current.push(url)
      return {
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        url,
        caption: '',
        createdAt: new Date().toISOString(),
        isNew: true,
      }
    })
    setImageInputs((prev) => [...prev, ...next])
  }

  const handleRemoveImage = (img) => {
    if (img.isNew && img.url) {
      URL.revokeObjectURL(img.url)
    }
    setImageInputs((prev) => prev.filter((item) => item.id !== img.id))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.title.trim()) return

    const notes = noteInputs
      .map((text, i) => ({ text: text.trim(), existing: formData.notes[i] }))
      .filter((entry) => entry.text.length > 0)
      .map((entry, i) =>
        entry.existing
          ? { ...entry.existing, text: entry.text }
          : { id: `new-note-${Date.now()}-${i}`, text: entry.text, createdAt: new Date().toISOString() }
      )

    onSave({
      ...formData,
      notes,
      images: imageInputs,
    })
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="piece-modal-title"
      onClick={(e) => e.target === e.currentTarget && !isSaving && onClose()}
    >
      <div className="modal">
        <header className="modal-header">
          <h2 className="modal-title" id="piece-modal-title">
            {piece ? 'Edit piece' : 'New work in progress'}
          </h2>
          <button type="button" className="modal-close" onClick={onClose} disabled={isSaving} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="piece-title">Title</label>
            <input
              id="piece-title"
              type="text"
              className="form-input"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Harbor Study IV"
              required
              autoFocus
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="piece-medium">Medium</label>
              <input
                id="piece-medium"
                type="text"
                className="form-input"
                value={formData.medium}
                onChange={(e) => setFormData((prev) => ({ ...prev, medium: e.target.value }))}
                placeholder="e.g., Oil on linen"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="piece-dimensions">Dimensions</label>
              <input
                id="piece-dimensions"
                type="text"
                className="form-input"
                value={formData.dimensions}
                onChange={(e) => setFormData((prev) => ({ ...prev, dimensions: e.target.value }))}
                placeholder="e.g., 36 × 48 in"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="piece-status">Status</label>
              <select
                id="piece-status"
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="piece-deadline">Deadline</label>
              <input
                id="piece-deadline"
                type="date"
                className="form-input"
                value={formData.deadline}
                onChange={(e) => setFormData((prev) => ({ ...prev, deadline: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Type</label>
            <div className="type-picker">
              {PIECE_TYPES.map((type) => (
                <label
                  key={type.value}
                  className={`type-picker__option ${formData.type === type.value ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="type"
                    value={type.value}
                    checked={formData.type === type.value}
                    onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value }))}
                  />
                  <span className={`status-dot ${type.dotClass}`} />
                  <span>{type.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Studio notes</label>
            {noteInputs.map((note, index) => (
              <div key={index} className="note-input-row">
                <input
                  type="text"
                  className="form-input"
                  value={note}
                  onChange={(e) =>
                    setNoteInputs((prev) => prev.map((n, i) => (i === index ? e.target.value : n)))
                  }
                  placeholder="Color mix, framing note, client request..."
                />
                {noteInputs.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={() => setNoteInputs((prev) => prev.filter((_, i) => i !== index))}
                    aria-label="Remove note"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => setNoteInputs((prev) => [...prev, ''])}
            >
              <Plus size={14} />
              Add note
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Progress photos</label>
            {imageInputs.length > 0 && (
              <div className="preview-grid">
                {imageInputs.map((img) => (
                  <div key={img.id} className="preview-item">
                    <img src={img.url} alt="Progress preview" />
                    {img.isNew && (
                      <button
                        type="button"
                        className="preview-item__remove"
                        onClick={() => handleRemoveImage(img)}
                        aria-label="Remove photo"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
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
                appendFiles(e.dataTransfer.files)
              }}
            >
              <ImagePlus size={20} />
              <span className="dropzone__title">Drop progress photos or click to browse</span>
              <span className="dropzone__hint">Uploaded securely to studio storage</span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                appendFiles(e.target.files)
                e.target.value = ''
              }}
              style={{ display: 'none' }}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : piece ? 'Save changes' : 'Create piece'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default PieceModal
