import { useState, useRef, useEffect } from 'react'
import { X, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { formatDeadlineInfo, formatDate } from '../utils/dateUtils'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from './ConfirmDialog'

const STATUS_OPTIONS = [
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
]

const TYPE_LABELS = {
  commission: 'Commission',
  gallery: 'Gallery',
  exploration: 'Exploration',
}

function PieceCard({
  piece,
  onEdit,
  onDelete,
  onStatusChange,
  onAddNote,
  onDeleteNote,
  onAddImage,
  onDeleteImage,
  onViewTimeline,
  onMoveToInventory,
}) {
  const toast = useToast()
  const [newNote, setNewNote] = useState('')
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const [confirmDeleteImage, setConfirmDeleteImage] = useState(null)
  const fileInputRef = useRef(null)

  const deadlineInfo = formatDeadlineInfo(piece.deadline)
  const images = (piece.images || []).filter((img) => img.url)
  const coverImage = images.length > 0 ? images[images.length - 1] : null

  useEffect(() => {
    if (lightboxIndex === null) return
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      else if (e.key === 'ArrowLeft' && lightboxIndex > 0) setLightboxIndex((i) => i - 1)
      else if (e.key === 'ArrowRight' && lightboxIndex < images.length - 1) setLightboxIndex((i) => i + 1)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lightboxIndex, images.length])

  const handleAddNote = async (e) => {
    e.preventDefault()
    if (!newNote.trim()) return
    try {
      await onAddNote(newNote.trim())
      setNewNote('')
      setShowNoteInput(false)
    } catch {
      toast.error('Could not save note')
    }
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      await onAddImage({ file })
      toast.success('Photo uploaded')
    } catch {
      toast.error('Could not upload photo')
    } finally {
      setUploading(false)
    }
  }

  const handleConfirmDeleteImage = async () => {
    if (!confirmDeleteImage) return
    try {
      await onDeleteImage(confirmDeleteImage.id)
      setConfirmDeleteImage(null)
      setLightboxIndex(null)
      toast.success('Photo removed')
    } catch {
      toast.error('Could not remove photo')
    }
  }

  const specParts = [piece.medium, piece.dimensions].filter(Boolean)

  return (
    <>
      <article className="piece-card">
        {coverImage && (
          <div
            className="piece-card__cover"
            onClick={() => setLightboxIndex(images.length - 1)}
            role="button"
            tabIndex={0}
            aria-label={`View progress photos for ${piece.title}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setLightboxIndex(images.length - 1)
              }
            }}
          >
            <img src={coverImage.url} alt={piece.title} loading="lazy" />
          </div>
        )}

        <div className="piece-card__body">
          <header className="piece-card__header">
            <div style={{ minWidth: 0 }}>
              <h3 className="piece-card__title">{piece.title}</h3>
              {specParts.length > 0 && (
                <p className="piece-card__spec">{specParts.join(', ')}</p>
              )}
            </div>
            <span className="tag">{TYPE_LABELS[piece.type] || 'Gallery'}</span>
          </header>

          <div className="piece-card__meta">
            <div className="piece-card__status">
              <span className={`status-dot ${piece.status}`} />
              <select
                value={piece.status}
                onChange={(e) => onStatusChange(e.target.value)}
                aria-label={`Status for ${piece.title}`}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            {deadlineInfo && (
              <span className={`piece-card__deadline ${deadlineInfo.urgency}`} title={deadlineInfo.formatted}>
                {deadlineInfo.label}
              </span>
            )}
          </div>

          <div className="piece-card__thumbs">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                className="piece-card__thumb"
                onClick={() => setLightboxIndex(idx)}
                title={formatDate(img.createdAt)}
              >
                <img src={img.url} alt={`Progress ${idx + 1}`} loading="lazy" />
              </button>
            ))}
            <button
              type="button"
              className="piece-card__thumb piece-card__thumb--add"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Add progress photo"
              aria-label="Add progress photo"
            >
              {uploading ? <span className="loading-spinner sm" /> : <Plus size={14} />}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
          </div>

          {(piece.notes?.length > 0 || showNoteInput) && (
            <div className="piece-card__notes">
              {piece.notes?.map((note) => (
                <div key={note.id} className="piece-note">
                  <span className="piece-note__text">{note.text}</span>
                  <button
                    type="button"
                    className="piece-note__remove"
                    onClick={() => onDeleteNote(note.id)}
                    aria-label="Delete note"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
              {showNoteInput && (
                <form onSubmit={handleAddNote} className="note-input-row" style={{ marginTop: 'var(--space-1)' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ padding: '0.32rem 0.55rem', fontSize: 'var(--text-xs)' }}
                    placeholder="Add a note..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="btn btn-primary btn-sm">Add</button>
                  <button
                    type="button"
                    className="btn-text"
                    onClick={() => {
                      setShowNoteInput(false)
                      setNewNote('')
                    }}
                  >
                    Cancel
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="piece-card__actions">
            {!showNoteInput && (
              <button type="button" className="btn-text" onClick={() => setShowNoteInput(true)}>
                Note
              </button>
            )}
            {images.length >= 2 && (
              <button type="button" className="btn-text" onClick={() => onViewTimeline(piece)}>
                Compare
              </button>
            )}
            <button type="button" className="btn-text" onClick={onEdit}>
              Edit
            </button>
            {piece.status === 'completed' && onMoveToInventory && (
              <button
                type="button"
                className="btn-text"
                style={{ color: 'var(--viridian)', fontWeight: 500 }}
                onClick={() => onMoveToInventory(piece)}
              >
                Move to inventory
              </button>
            )}
            <button
              type="button"
              className="btn-text danger"
              style={{ marginLeft: 'auto' }}
              onClick={onDelete}
            >
              Delete
            </button>
          </div>
        </div>
      </article>

      {lightboxIndex !== null && images[lightboxIndex] && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Progress photo viewer"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            className="lightbox__close"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close viewer"
          >
            <X size={18} />
          </button>
          {lightboxIndex > 0 && (
            <button
              type="button"
              className="lightbox__nav lightbox__nav--prev"
              onClick={(e) => {
                e.stopPropagation()
                setLightboxIndex((i) => i - 1)
              }}
              aria-label="Previous photo"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <img
            src={images[lightboxIndex].url}
            alt={`Progress photo ${lightboxIndex + 1}`}
            className="lightbox__img"
            onClick={(e) => e.stopPropagation()}
          />
          {lightboxIndex < images.length - 1 && (
            <button
              type="button"
              className="lightbox__nav lightbox__nav--next"
              onClick={(e) => {
                e.stopPropagation()
                setLightboxIndex((i) => i + 1)
              }}
              aria-label="Next photo"
            >
              <ChevronRight size={20} />
            </button>
          )}
          <div className="lightbox__bar" onClick={(e) => e.stopPropagation()}>
            <span>
              {formatDate(images[lightboxIndex].createdAt)} — {lightboxIndex + 1} / {images.length}
            </span>
            <button
              type="button"
              className="btn-text"
              style={{ color: '#F0A4A4' }}
              onClick={() => setConfirmDeleteImage(images[lightboxIndex])}
            >
              Delete
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteImage)}
        title="Delete progress photo?"
        message="This removes the photo permanently."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDeleteImage}
        onCancel={() => setConfirmDeleteImage(null)}
      />
    </>
  )
}

export default PieceCard
