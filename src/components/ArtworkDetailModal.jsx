import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatDate } from '../utils/dateUtils'
import { ARTWORK_STATUSES, formatArtworkPrice } from './ArtCard'

function ArtworkDetailModal({ artwork, onClose, onEdit, onArchive, onDelete }) {
  const { user } = useAuth()
  const toast = useToast()

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  if (!artwork) return null

  const statusMeta = ARTWORK_STATUSES[artwork.status || 'available'] || ARTWORK_STATUSES.available

  const copyWallLabel = async () => {
    const artistLine = user?.name || 'Artist'
    const titleLine = `${artwork.title}${artwork.yearCompleted ? `, ${artwork.yearCompleted}` : ''}`
    const mediumLine = [artwork.medium, artwork.dimensions].filter(Boolean).join(', ')
    const priceLine = formatArtworkPrice(artwork)
    const label = [artistLine, titleLine, mediumLine, artwork.edition, priceLine].filter(Boolean).join('\n')
    try {
      await navigator.clipboard.writeText(label)
      toast.success('Wall label copied')
    } catch {
      toast.error('Could not copy wall label')
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artwork-detail-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal modal-full tear-sheet-printable">
        <div className="tear-sheet-only">
          <strong>{user?.name || 'Atelier Studio'}</strong> — Artwork Tear Sheet
        </div>

        <header className="modal-header">
          <div>
            <h2 className="modal-title" id="artwork-detail-title">
              {artwork.title}
              {artwork.yearCompleted ? `, ${artwork.yearCompleted}` : ''}
            </h2>
            <p className="modal-subtitle">{artwork.medium}</p>
          </div>
          <button type="button" className="modal-close no-print" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <div className="artwork-detail">
          <div className="artwork-detail__media">
            {artwork.highResUrl || artwork.thumbnailUrl ? (
              <img src={artwork.highResUrl || artwork.thumbnailUrl} alt={artwork.title} />
            ) : (
              <div className="art-card__placeholder" style={{ minHeight: 280 }}>
                <span>No image uploaded</span>
              </div>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
              <span className="status-inline">
                <span className={`status-dot ${artwork.status || 'available'}`} />
                {statusMeta.label}
              </span>
              {artwork.archived && <span className="tag">Archived</span>}
            </div>

            <dl className="artwork-detail__meta-list">
              <dt>Artist</dt>
              <dd>{user?.name || '—'}</dd>
              <dt>Medium</dt>
              <dd>{artwork.medium || '—'}</dd>
              <dt>Year</dt>
              <dd className="tabular">{artwork.yearCompleted || '—'}</dd>
              <dt>Dimensions</dt>
              <dd>{artwork.dimensions || '—'}</dd>
              {artwork.edition && (
                <>
                  <dt>Edition</dt>
                  <dd>{artwork.edition}</dd>
                </>
              )}
              <dt>Price</dt>
              <dd className="tabular">{formatArtworkPrice(artwork)}</dd>
              <dt>Location</dt>
              <dd>{artwork.location || 'Studio'}</dd>
              {artwork.status === 'sold' && artwork.buyerName && (
                <>
                  <dt>Collector</dt>
                  <dd>{artwork.buyerName}</dd>
                </>
              )}
              {artwork.status === 'sold' && artwork.soldDate && (
                <>
                  <dt>Sale date</dt>
                  <dd>{formatDate(artwork.soldDate)}</dd>
                </>
              )}
            </dl>

            {artwork.notes && (
              <div style={{ marginBottom: 'var(--space-5)' }}>
                <div className="form-label" style={{ marginBottom: '0.25rem' }}>Provenance & notes</div>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap' }}>
                  {artwork.notes}
                </p>
              </div>
            )}

            <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <button type="button" className="btn btn-primary" onClick={copyWallLabel}>
                Copy wall label
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                Print tear sheet
              </button>
              {artwork.highResUrl && (
                <a
                  href={artwork.highResUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="btn"
                >
                  High-res
                </a>
              )}
              <button type="button" className="btn" onClick={() => { onClose(); onEdit(artwork) }}>
                Edit
              </button>
              <button type="button" className="btn" onClick={() => onArchive(artwork)}>
                {artwork.archived ? 'Restore' : 'Archive'}
              </button>
              <button type="button" className="btn btn-danger" onClick={() => { onClose(); onDelete(artwork) }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ArtworkDetailModal
