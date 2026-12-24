import { useState, useMemo } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { Search, LayoutGrid, List } from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { generateCSV, downloadCSV } from '../utils/csv'
import ArtCard, { ARTWORK_STATUSES, formatArtworkPrice } from '../components/ArtCard'
import ArtworkModal from '../components/ArtworkModal'
import ArtworkDetailModal from '../components/ArtworkDetailModal'
import ConfirmDialog from '../components/ConfirmDialog'

const STATUS_FILTERS = [
  { key: 'active', label: 'Active' },
  { key: 'available', label: 'Available' },
  { key: 'consignment', label: 'Consignment' },
  { key: 'exhibited', label: 'Exhibited' },
  { key: 'reserved', label: 'Reserved' },
  { key: 'sold', label: 'Sold' },
  { key: 'archived', label: 'Archived' },
  { key: 'all', label: 'All' },
]

function Inventory() {
  const { sessionToken } = useAuth()
  const toast = useToast()

  const artworks = useQuery(api.artworks.list, sessionToken ? { sessionToken } : 'skip') || []
  const createArtwork = useMutation(api.artworks.create)
  const updateArtwork = useMutation(api.artworks.update)
  const removeArtwork = useMutation(api.artworks.remove)
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)

  const [statusFilter, setStatusFilter] = useState('active')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState('grid')

  const [editingArtwork, setEditingArtwork] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [viewingArtwork, setViewingArtwork] = useState(null)
  const [deletingArtwork, setDeletingArtwork] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  const summary = useMemo(() => {
    const active = artworks.filter((a) => !a.archived)
    const available = active.filter((a) => (a.status || 'available') === 'available')
    const sold = artworks.filter((a) => a.status === 'sold')
    return {
      activeCount: active.length,
      availableCount: available.length,
      availableValue: available.reduce((sum, a) => sum + (a.price || 0), 0),
      soldCount: sold.length,
      soldRevenue: sold.reduce((sum, a) => sum + (a.soldPrice ?? a.price ?? 0), 0),
    }
  }, [artworks])

  const filteredArtworks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = artworks.filter((art) => {
      const status = art.status || 'available'
      if (statusFilter === 'active' && art.archived) return false
      else if (statusFilter === 'archived' && !art.archived) return false
      else if (statusFilter !== 'all' && statusFilter !== 'active' && statusFilter !== 'archived') {
        if (art.archived || status !== statusFilter) return false
      }
      if (!q) return true
      return (
        (art.title || '').toLowerCase().includes(q) ||
        (art.medium || '').toLowerCase().includes(q) ||
        (art.location || '').toLowerCase().includes(q) ||
        (art.notes || '').toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0)
      if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0)
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
  }, [artworks, statusFilter, searchQuery, sortBy])

  const handleSaveArtwork = async (data) => {
    setIsSaving(true)
    try {
      let storageId
      if (data.imageFile) {
        const uploadUrl = await generateUploadUrl({ sessionToken })
        const res = await fetch(uploadUrl, {
          method: 'POST',
          headers: { 'Content-Type': data.imageFile.type || 'application/octet-stream' },
          body: data.imageFile,
        })
        if (!res.ok) throw new Error('Image upload failed')
        const json = await res.json()
        storageId = json.storageId
      }

      const payload = {
        sessionToken,
        title: data.title,
        medium: data.medium,
        yearCompleted: data.yearCompleted,
        dimensions: data.dimensions,
        edition: data.edition,
        status: data.status,
        price: data.price,
        soldPrice: data.soldPrice,
        soldDate: data.soldDate,
        buyerName: data.buyerName,
        location: data.location,
        notes: data.notes,
        ...(storageId ? { storageId } : {}),
      }

      if (data.id) {
        await updateArtwork({ ...payload, id: data.id })
        toast.success('Artwork updated')
      } else {
        await createArtwork({ ...payload, archived: false })
        toast.success('Artwork added')
      }

      setShowModal(false)
      setEditingArtwork(null)
    } catch {
      toast.error('Could not save artwork')
    } finally {
      setIsSaving(false)
    }
  }

  const handleArchive = async (artwork) => {
    try {
      await updateArtwork({ sessionToken, id: artwork.id, archived: !artwork.archived })
      if (viewingArtwork?.id === artwork.id) {
        setViewingArtwork((prev) => (prev ? { ...prev, archived: !prev.archived } : null))
      }
      toast.success(artwork.archived ? 'Restored' : 'Archived')
    } catch {
      toast.error('Could not update artwork')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingArtwork) return
    try {
      await removeArtwork({ sessionToken, id: deletingArtwork.id })
      toast.success('Artwork deleted')
      setDeletingArtwork(null)
    } catch {
      toast.error('Could not delete artwork')
    }
  }

  const handleExportCSV = () => {
    const csv = generateCSV(
      ['Title', 'Year', 'Medium', 'Dimensions', 'Edition', 'Status', 'Price', 'Sold Price', 'Sale Date', 'Collector', 'Location', 'Archived', 'Notes'],
      filteredArtworks.map((a) => [
        a.title,
        a.yearCompleted ?? '',
        a.medium,
        a.dimensions ?? '',
        a.edition ?? '',
        a.status ?? 'available',
        a.price ?? '',
        a.soldPrice ?? '',
        a.soldDate ?? '',
        a.buyerName ?? '',
        a.location ?? '',
        a.archived ? 'Yes' : 'No',
        a.notes ?? '',
      ])
    )
    downloadCSV('atelier-inventory.csv', csv)
    toast.success(`Exported ${filteredArtworks.length} works`)
  }

  return (
    <div>
      <header className="page-header">
        <h1 className="page-header__title">Art Inventory</h1>
        <div className="page-header__actions">
          {artworks.length > 0 && (
            <button type="button" className="btn" onClick={handleExportCSV}>
              Export CSV
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingArtwork(null)
              setShowModal(true)
            }}
          >
            Add artwork
          </button>
        </div>
      </header>

      <section className="summary-bar" aria-label="Inventory summary">
        <div className="summary-item">
          <span className="summary-item__value">{summary.activeCount}</span>
          <span className="summary-item__label">Active works</span>
        </div>
        <div className="summary-item">
          <span className="summary-item__value">{summary.availableCount}</span>
          <span className="summary-item__label">Available</span>
        </div>
        <div className="summary-item">
          <span className="summary-item__value">${summary.availableValue.toLocaleString()}</span>
          <span className="summary-item__label">Available value</span>
        </div>
        <div className="summary-item">
          <span className="summary-item__value">{summary.soldCount}</span>
          <span className="summary-item__label">${summary.soldRevenue.toLocaleString()} sold</span>
        </div>
      </section>

      <div className="toolbar">
        <div className="toolbar__group">
          <select
            className="toolbar__select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.key} value={f.key}>{f.label}</option>
            ))}
          </select>
          <div className="search-field">
            <Search size={14} className="search-field__icon" />
            <input
              type="search"
              className="search-field__input"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="toolbar__group">
          <select
            className="toolbar__select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort inventory"
          >
            <option value="newest">Newest</option>
            <option value="price-desc">Price high–low</option>
            <option value="price-asc">Price low–high</option>
            <option value="title">Title A–Z</option>
          </select>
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
      </div>

      {filteredArtworks.length === 0 ? (
        <div className="empty-state">
          <h3>{artworks.length === 0 ? 'Your catalogue is empty' : 'No matching artworks'}</h3>
          <p>
            {artworks.length === 0
              ? 'Add finished works directly or promote completed pieces from your studio.'
              : 'Try another filter or search term.'}
          </p>
          {artworks.length === 0 && (
            <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
              Add artwork
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="inventory-grid">
          {filteredArtworks.map((artwork) => (
            <ArtCard
              key={artwork.id}
              artwork={artwork}
              onView={setViewingArtwork}
              onEdit={(a) => {
                setEditingArtwork(a)
                setShowModal(true)
              }}
              onArchive={handleArchive}
              onDelete={setDeletingArtwork}
            />
          ))}
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Work</th>
                <th>Medium & Size</th>
                <th>Status</th>
                <th>Price</th>
                <th>Location</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredArtworks.map((art) => {
                const statusKey = art.status || 'available'
                const statusMeta = ARTWORK_STATUSES[statusKey] || ARTWORK_STATUSES.available
                return (
                  <tr key={art.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        {art.thumbnailUrl ? (
                          <img src={art.thumbnailUrl} alt="" className="data-table__thumb" />
                        ) : (
                          <div className="data-table__thumb-placeholder">{(art.title || 'A').charAt(0)}</div>
                        )}
                        <button
                          type="button"
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-display)', fontSize: 'var(--text-md)' }}
                          onClick={() => setViewingArtwork(art)}
                        >
                          {art.title}{art.yearCompleted ? `, ${art.yearCompleted}` : ''}
                        </button>
                      </div>
                    </td>
                    <td>
                      <div>{art.medium}</div>
                      {art.dimensions && (
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>{art.dimensions}</div>
                      )}
                    </td>
                    <td>
                      <span className="status-inline">
                        <span className={`status-dot ${statusKey}`} />
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="tabular">{formatArtworkPrice(art)}</td>
                    <td>{art.location || '—'}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'inline-flex', gap: 'var(--space-3)' }}>
                        <button type="button" className="btn-text" onClick={() => { setEditingArtwork(art); setShowModal(true) }}>Edit</button>
                        <button type="button" className="btn-text" onClick={() => handleArchive(art)}>{art.archived ? 'Restore' : 'Archive'}</button>
                        <button type="button" className="btn-text danger" onClick={() => setDeletingArtwork(art)}>Delete</button>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <ArtworkModal
          artwork={editingArtwork}
          isSaving={isSaving}
          onSave={handleSaveArtwork}
          onClose={() => {
            setShowModal(false)
            setEditingArtwork(null)
          }}
        />
      )}

      {viewingArtwork && (
        <ArtworkDetailModal
          artwork={viewingArtwork}
          onClose={() => setViewingArtwork(null)}
          onEdit={(a) => {
            setEditingArtwork(a)
            setShowModal(true)
          }}
          onArchive={handleArchive}
          onDelete={setDeletingArtwork}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingArtwork)}
        title={`Delete "${deletingArtwork?.title || 'artwork'}"?`}
        message="This permanently removes the artwork record and its uploaded image."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingArtwork(null)}
      />
    </div>
  )
}

export default Inventory
