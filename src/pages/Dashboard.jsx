import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from 'convex/react'
import { Search, LayoutGrid, Columns3 } from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'
import { useCollectors } from '../context/CollectorContext'
import { useToast } from '../context/ToastContext'
import { usePieces } from '../hooks/usePieces'
import { daysUntil, isOverdue } from '../utils/dateUtils'
import PieceCard from '../components/PieceCard'
import PieceModal from '../components/PieceModal'
import TimelineModal from '../components/TimelineModal'
import MoveToInventoryModal from '../components/MoveToInventoryModal'
import ConfirmDialog from '../components/ConfirmDialog'

const TYPE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'commission', label: 'Commissions' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'exploration', label: 'Exploration' },
]

const KANBAN_COLUMNS = [
  { status: 'not-started', label: 'Not started' },
  { status: 'in-progress', label: 'In progress' },
  { status: 'completed', label: 'Completed' },
]

function Dashboard() {
  const navigate = useNavigate()
  const toast = useToast()
  const { sessionToken } = useAuth()
  const { reminders } = useCollectors()
  const {
    pieces,
    addPiece,
    updatePiece,
    deletePiece,
    addNote,
    deleteNote,
    addImage,
    deleteImage,
  } = usePieces()

  const artworks = useQuery(api.artworks.list, sessionToken ? { sessionToken } : 'skip') || []
  const materials = useQuery(api.materials.list, sessionToken ? { sessionToken } : 'skip') || []
  const createArtwork = useMutation(api.artworks.create)

  const [activeFilter, setActiveFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('deadline')
  const [viewMode, setViewMode] = useState('grid')

  const [modalOpen, setModalOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingPiece, setEditingPiece] = useState(null)
  const [timelinePiece, setTimelinePiece] = useState(null)
  const [moveToInventoryPiece, setMoveToInventoryPiece] = useState(null)
  const [deletingPiece, setDeletingPiece] = useState(null)

  const pulse = useMemo(() => {
    const activeWorks = pieces.filter((p) => p.status !== 'completed').length
    const upcomingDeadlines = pieces.filter((p) => {
      if (p.status === 'completed' || !p.deadline) return false
      const days = daysUntil(p.deadline)
      return days !== null && days >= 0 && days <= 14
    }).length
    const overdueDeadlines = pieces.filter((p) => p.status !== 'completed' && isOverdue(p.deadline)).length

    const availableArtworks = artworks.filter((a) => !a.archived && (a.status || 'available') === 'available')
    const availableValue = availableArtworks.reduce((sum, a) => sum + (a.price || 0), 0)

    const dueReminders = reminders.filter((r) => !r.completed && isOverdue(r.dueDate)).length
    const lowStock = materials.filter((m) => !m.isWishlist && (m.quantity ?? 0) <= (m.minQuantity ?? 1)).length

    return {
      activeWorks,
      upcomingDeadlines,
      overdueDeadlines,
      availableCount: availableArtworks.length,
      availableValue,
      dueReminders,
      lowStock,
    }
  }, [pieces, artworks, materials, reminders])

  const filteredPieces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = pieces.filter((piece) => {
      if (activeFilter !== 'all' && piece.type !== activeFilter) return false
      if (!q) return true
      return (
        (piece.title || '').toLowerCase().includes(q) ||
        (piece.medium || '').toLowerCase().includes(q) ||
        (piece.notes || []).some((n) => (n.text || '').toLowerCase().includes(q))
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      if (sortBy === 'newest') return (b.createdAt || 0) - (a.createdAt || 0)
      if (!a.deadline && !b.deadline) return (b.createdAt || 0) - (a.createdAt || 0)
      if (!a.deadline) return 1
      if (!b.deadline) return -1
      return a.deadline.localeCompare(b.deadline)
    })
  }, [pieces, activeFilter, searchQuery, sortBy])

  const handleSavePiece = async (pieceData) => {
    setIsSaving(true)
    try {
      let pieceId = editingPiece?.id

      if (editingPiece) {
        await updatePiece(editingPiece.id, {
          title: pieceData.title,
          medium: pieceData.medium,
          dimensions: pieceData.dimensions,
          deadline: pieceData.deadline,
          status: pieceData.status,
          type: pieceData.type,
        })
      } else {
        const result = await addPiece(pieceData)
        pieceId = result.id
      }

      if (pieceData.notes && pieceId) {
        const existingNoteIds = new Set((editingPiece?.notes || []).map((n) => n.id))
        for (const note of pieceData.notes) {
          if (!existingNoteIds.has(note.id) && note.text.trim()) {
            await addNote(pieceId, note.text)
          }
        }
      }

      if (pieceData.images && pieceId) {
        for (const img of pieceData.images) {
          if (img.isNew && img.file) {
            await addImage(pieceId, { file: img.file, caption: img.caption })
          }
        }
      }

      toast.success(editingPiece ? 'Piece updated' : 'Piece added')
      setModalOpen(false)
      setEditingPiece(null)
    } catch {
      toast.error('Could not save piece')
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingPiece) return
    try {
      await deletePiece(deletingPiece.id)
      toast.success('Piece deleted')
      setDeletingPiece(null)
    } catch {
      toast.error('Could not delete piece')
    }
  }

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updatePiece(id, { status: newStatus })
    } catch {
      toast.error('Could not update status')
    }
  }

  const handleConfirmMoveToInventory = async (inventoryData) => {
    if (!sessionToken || !moveToInventoryPiece) return
    setIsSaving(true)
    try {
      await createArtwork({
        sessionToken,
        title: inventoryData.title,
        medium: inventoryData.medium,
        dimensions: inventoryData.dimensions,
        yearCompleted: inventoryData.yearCompleted,
        price: inventoryData.price,
        status: inventoryData.status,
        location: inventoryData.location,
        notes: inventoryData.notes,
        storageId: inventoryData.storageId,
        thumbnailUrl: inventoryData.thumbnailUrl,
        highResUrl: inventoryData.highResUrl,
        archived: false,
      })

      await deletePiece(moveToInventoryPiece.id, {
        preserveStorageIds: inventoryData.storageId ? [inventoryData.storageId] : [],
      })

      setMoveToInventoryPiece(null)
      toast.success('Moved to inventory', {
        action: { label: 'View', onClick: () => navigate('/inventory') },
      })
    } catch {
      toast.error('Could not move piece to inventory')
    } finally {
      setIsSaving(false)
    }
  }

  const renderPieceCard = (piece) => (
    <PieceCard
      key={piece.id}
      piece={piece}
      onEdit={() => {
        setEditingPiece(piece)
        setModalOpen(true)
      }}
      onDelete={() => setDeletingPiece(piece)}
      onStatusChange={(status) => handleStatusChange(piece.id, status)}
      onAddNote={(text) => addNote(piece.id, text)}
      onDeleteNote={(noteId) => deleteNote(piece.id, noteId)}
      onAddImage={(imageData) => addImage(piece.id, imageData)}
      onDeleteImage={(imageId) => deleteImage(piece.id, imageId)}
      onViewTimeline={(p) => setTimelinePiece(p)}
      onMoveToInventory={(p) => setMoveToInventoryPiece(p)}
    />
  )

  const alertsCount = pulse.dueReminders + pulse.lowStock

  return (
    <div>
      <header className="page-header">
        <h1 className="page-header__title">Works in Progress</h1>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingPiece(null)
              setModalOpen(true)
            }}
          >
            New piece
          </button>
        </div>
      </header>

      <section className="summary-bar" aria-label="Studio summary">
        <div className="summary-item">
          <span className="summary-item__value">{pulse.activeWorks}</span>
          <span className="summary-item__label">Active works</span>
        </div>
        <div className="summary-item">
          <span className="summary-item__value">{pulse.upcomingDeadlines}</span>
          <span className={`summary-item__label ${pulse.overdueDeadlines > 0 ? 'alert' : ''}`}>
            {pulse.overdueDeadlines > 0 ? `Due in 14d (${pulse.overdueDeadlines} overdue)` : 'Due in 14 days'}
          </span>
        </div>
        <Link to="/inventory" className="summary-item">
          <span className="summary-item__value">{pulse.availableCount}</span>
          <span className="summary-item__label">
            Available (${pulse.availableValue.toLocaleString()})
          </span>
        </Link>
        <Link to={pulse.dueReminders > 0 ? '/reminders' : '/materials'} className="summary-item">
          <span className="summary-item__value">{alertsCount}</span>
          <span className={`summary-item__label ${alertsCount > 0 ? 'alert' : ''}`}>
            {pulse.dueReminders} reminders, {pulse.lowStock} low stock
          </span>
        </Link>
      </section>

      <div className="toolbar">
        <div className="tabs" role="tablist" aria-label="Filter by type">
          {TYPE_FILTERS.map((f) => {
            const count = f.key === 'all' ? pieces.length : pieces.filter((p) => p.type === f.key).length
            return (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={activeFilter === f.key}
                className={`tab ${activeFilter === f.key ? 'active' : ''}`}
                onClick={() => setActiveFilter(f.key)}
              >
                {f.label}
                <span className="tab__count">{count}</span>
              </button>
            )
          })}
        </div>

        <div className="toolbar__group">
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
          <select
            className="toolbar__select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort pieces"
          >
            <option value="deadline">Deadline</option>
            <option value="newest">Newest</option>
            <option value="title">Title</option>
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
              className={`view-switch__btn ${viewMode === 'board' ? 'active' : ''}`}
              onClick={() => setViewMode('board')}
              aria-label="Board view"
            >
              <Columns3 size={14} />
            </button>
          </div>
        </div>
      </div>

      {filteredPieces.length === 0 && pieces.length === 0 ? (
        <div className="empty-state">
          <h3>Nothing on the easel yet</h3>
          <p>Add a work in progress to keep notes, deadlines, and photos in one place.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingPiece(null)
              setModalOpen(true)
            }}
          >
            New piece
          </button>
        </div>
      ) : filteredPieces.length === 0 ? (
        <div className="empty-state">
          <h3>No matching pieces</h3>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setActiveFilter('all')
              setSearchQuery('')
            }}
          >
            Clear filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="pieces-grid">
          {filteredPieces.map(renderPieceCard)}
          <button
            type="button"
            className="add-piece-tile"
            onClick={() => {
              setEditingPiece(null)
              setModalOpen(true)
            }}
          >
            + New piece
          </button>
        </div>
      ) : (
        <div className="kanban-board">
          {KANBAN_COLUMNS.map((col) => {
            const colPieces = filteredPieces.filter((p) => p.status === col.status)
            return (
              <section key={col.status} className="kanban-column" aria-label={col.label}>
                <header className="kanban-column__header">
                  <span className="kanban-column__title">
                    <span className={`status-dot ${col.status}`} />
                    {col.label}
                  </span>
                  <span className="kanban-column__count">{colPieces.length}</span>
                </header>
                {colPieces.length === 0 ? (
                  <div className="kanban-column__empty">None</div>
                ) : (
                  colPieces.map(renderPieceCard)
                )}
              </section>
            )
          })}
        </div>
      )}

      {modalOpen && (
        <PieceModal
          piece={editingPiece}
          isSaving={isSaving}
          onSave={handleSavePiece}
          onClose={() => {
            setModalOpen(false)
            setEditingPiece(null)
          }}
        />
      )}

      {timelinePiece && (
        <TimelineModal piece={timelinePiece} onClose={() => setTimelinePiece(null)} />
      )}

      {moveToInventoryPiece && (
        <MoveToInventoryModal
          piece={moveToInventoryPiece}
          isSaving={isSaving}
          onConfirm={handleConfirmMoveToInventory}
          onClose={() => setMoveToInventoryPiece(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deletingPiece)}
        title={`Delete "${deletingPiece?.title || 'piece'}"?`}
        message="This permanently removes the piece, its notes, and all attached progress photos."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingPiece(null)}
      />
    </div>
  )
}

export default Dashboard
