export const ARTWORK_STATUSES = {
  available: { label: 'Available' },
  consignment: { label: 'Consignment' },
  exhibited: { label: 'Exhibited' },
  reserved: { label: 'Reserved' },
  sold: { label: 'Sold' },
}

export function formatArtworkPrice(artwork) {
  if (artwork.status === 'sold' && artwork.soldPrice != null) {
    return `$${Number(artwork.soldPrice).toLocaleString()} (sold)`
  }
  if (artwork.price != null && artwork.price > 0) {
    return `$${Number(artwork.price).toLocaleString()}`
  }
  return 'Price on inquiry'
}

function ArtCard({ artwork, onView, onEdit, onArchive, onDelete }) {
  const statusKey = artwork.status || 'available'
  const statusMeta = ARTWORK_STATUSES[statusKey] || ARTWORK_STATUSES.available
  const metaParts = [artwork.medium, artwork.dimensions].filter(Boolean)

  return (
    <article className={`art-card ${artwork.archived ? 'art-card--archived' : ''}`}>
      <button
        type="button"
        className="art-card__media"
        onClick={() => onView(artwork)}
        aria-label={`View details for ${artwork.title}`}
      >
        {artwork.thumbnailUrl ? (
          <img src={artwork.thumbnailUrl} alt={artwork.title} loading="lazy" />
        ) : (
          <div className="art-card__placeholder">
            <span>{(artwork.title || 'A').charAt(0)}</span>
          </div>
        )}
      </button>

      <div className="art-card__info">
        <h3 className="art-card__title" onClick={() => onView(artwork)}>
          {artwork.title}
          {artwork.yearCompleted ? `, ${artwork.yearCompleted}` : ''}
        </h3>
        {metaParts.length > 0 && (
          <p className="art-card__medium">{metaParts.join(', ')}</p>
        )}
        <div className="art-card__meta">
          <span className="status-inline">
            <span className={`status-dot ${statusKey}`} />
            {artwork.archived ? 'Archived' : statusMeta.label}
          </span>
          <span>{formatArtworkPrice(artwork)}</span>
        </div>
        <div className="art-card__actions">
          <button type="button" className="btn-text" onClick={() => onEdit(artwork)}>Edit</button>
          <button type="button" className="btn-text" onClick={() => onArchive(artwork)}>
            {artwork.archived ? 'Restore' : 'Archive'}
          </button>
          {artwork.highResUrl && (
            <a
              href={artwork.highResUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="btn-text"
            >
              Download
            </a>
          )}
          <button
            type="button"
            className="btn-text danger"
            style={{ marginLeft: 'auto' }}
            onClick={() => onDelete(artwork)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  )
}

export default ArtCard
