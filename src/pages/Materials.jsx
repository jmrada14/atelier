import { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { Plus, Minus, Search, X } from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { resolvePigmentColor } from '../utils/pigments'
import { formatDate } from '../utils/dateUtils'
import ConfirmDialog from '../components/ConfirmDialog'

const CATEGORIES = [
  { key: 'paints', label: 'Paints & pigments' },
  { key: 'brushes', label: 'Brushes & tools' },
  { key: 'surfaces', label: 'Surfaces & canvas' },
  { key: 'mediums', label: 'Mediums & solvents' },
  { key: 'other', label: 'Other supplies' },
]

const SUPPLIERS = [
  { name: 'Blick Art Materials', url: 'https://www.dickblick.com/search/?q=' },
  { name: "Jerry's Artarama", url: 'https://www.jerrysartarama.com/search?q=' },
  { name: 'Utrecht', url: 'https://www.utrechtart.com/search?q=' },
  { name: "Jackson's Art", url: 'https://www.jacksonsart.com/search/?q=' },
  { name: 'Amazon', url: 'https://www.amazon.com/s?k=' },
]

const PAINT_BRANDS = [
  'Golden', 'Liquitex', 'Winsor & Newton', 'Gamblin', 'Old Holland',
  'Sennelier', 'Daniel Smith', 'M. Graham', 'Holbein', 'Williamsburg',
  'Utrecht', 'Grumbacher', 'Schmincke', 'Rembrandt', 'Other',
]

function formatCurrency(amount) {
  if (amount == null || isNaN(amount)) return '$0'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

function Materials() {
  const { sessionToken } = useAuth()
  const toast = useToast()

  const allMaterials = useQuery(api.materials.list, sessionToken ? { sessionToken } : 'skip') || []
  const createMaterial = useMutation(api.materials.create)
  const updateMaterial = useMutation(api.materials.update)
  const removeMaterial = useMutation(api.materials.remove)

  const [activeTab, setActiveTab] = useState('inventory')
  const [filterCategory, setFilterCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('low-stock')
  const [showLowStockOnly, setShowLowStockOnly] = useState(false)
  const [openBuyMenuId, setOpenBuyMenuId] = useState(null)

  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const buyMenuRef = useRef(null)

  const [formData, setFormData] = useState({
    name: '',
    category: 'paints',
    quantity: 1,
    lowStockThreshold: 1,
    brand: '',
    colorCode: '',
    size: '',
    cost: '',
    purchaseDate: '',
    purchaseLink: '',
    notes: '',
  })

  useEffect(() => {
    if (!openBuyMenuId) return
    const handleClick = (e) => {
      if (buyMenuRef.current && !buyMenuRef.current.contains(e.target)) setOpenBuyMenuId(null)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenBuyMenuId(null)
    }
    document.addEventListener('mousedown', handleClick)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      window.removeEventListener('keydown', handleKey)
    }
  }, [openBuyMenuId])

  const inventory = useMemo(() => allMaterials.filter((m) => !m.isWishlist), [allMaterials])
  const wishlist = useMemo(() => allMaterials.filter((m) => m.isWishlist), [allMaterials])
  const isLowStock = (item) => (item.quantity ?? 0) <= (item.minQuantity ?? 1)

  const stats = useMemo(() => {
    const lowStock = inventory.filter(isLowStock)
    const totalValue = inventory.reduce((sum, i) => sum + ((i.price || 0) * (i.quantity || 0)), 0)
    const totalUnits = inventory.reduce((sum, i) => sum + (i.quantity || 0), 0)
    const wishlistValue = wishlist.reduce((sum, i) => sum + (i.price || 0), 0)
    return { lowStock, totalValue, totalUnits, wishlistValue }
  }, [inventory, wishlist])

  const currentList = activeTab === 'inventory' ? inventory : wishlist

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = currentList.filter((item) => {
      if (filterCategory !== 'all' && item.category !== filterCategory) return false
      if (showLowStockOnly && activeTab === 'inventory' && !isLowStock(item)) return false
      if (!q) return true
      return (
        (item.name || '').toLowerCase().includes(q) ||
        (item.brand || '').toLowerCase().includes(q) ||
        (item.color || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '')
      if (sortBy === 'value') return ((b.price || 0) * (b.quantity || 1)) - ((a.price || 0) * (a.quantity || 1))
      if (sortBy === 'category') return (a.category || '').localeCompare(b.category || '')
      const aLow = activeTab === 'inventory' && isLowStock(a) ? 0 : 1
      const bLow = activeTab === 'inventory' && isLowStock(b) ? 0 : 1
      if (aLow !== bLow) return aLow - bLow
      return (a.name || '').localeCompare(b.name || '')
    })
  }, [currentList, filterCategory, showLowStockOnly, activeTab, searchQuery, sortBy])

  const openAddModal = () => {
    setEditingItem(null)
    setFormData({
      name: '',
      category: 'paints',
      quantity: 1,
      lowStockThreshold: 1,
      brand: '',
      colorCode: '',
      size: '',
      cost: '',
      purchaseDate: '',
      purchaseLink: '',
      notes: '',
    })
    setShowModal(true)
  }

  const openEditModal = (item) => {
    setEditingItem(item)
    setFormData({
      name: item.name || '',
      category: item.category || 'other',
      quantity: item.quantity ?? 1,
      lowStockThreshold: item.minQuantity ?? 1,
      brand: item.brand || '',
      colorCode: item.color || '',
      size: item.unit || '',
      cost: item.price != null ? String(item.price) : '',
      purchaseDate: item.lastPurchased ? new Date(item.lastPurchased).toISOString().split('T')[0] : '',
      purchaseLink: item.purchaseUrl || '',
      notes: item.notes || '',
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) return
    setIsSaving(true)
    try {
      const payload = {
        sessionToken,
        name: formData.name.trim(),
        category: formData.category,
        brand: formData.brand || undefined,
        color: formData.colorCode.trim() || undefined,
        quantity: Number(formData.quantity) || 0,
        unit: formData.size.trim() || undefined,
        minQuantity: Number(formData.lowStockThreshold) || 1,
        purchaseUrl: formData.purchaseLink.trim() || undefined,
        price: formData.cost === '' ? undefined : Number(formData.cost),
        isWishlist: editingItem ? editingItem.isWishlist : activeTab === 'wishlist',
        notes: formData.notes.trim() || undefined,
      }

      if (editingItem) {
        await updateMaterial({
          ...payload,
          id: editingItem.id,
          lastPurchased: formData.purchaseDate ? new Date(formData.purchaseDate).getTime() : undefined,
        })
        toast.success('Supply updated')
      } else {
        await createMaterial(payload)
        toast.success(activeTab === 'wishlist' ? 'Added to wishlist' : 'Supply added')
      }

      setShowModal(false)
      setEditingItem(null)
    } catch {
      toast.error('Could not save material')
    } finally {
      setIsSaving(false)
    }
  }

  const updateQty = async (item, delta) => {
    const nextQty = Math.max(0, (item.quantity ?? 0) + delta)
    try {
      await updateMaterial({ sessionToken, id: item.id, quantity: nextQty })
    } catch {
      toast.error('Could not update quantity')
    }
  }

  const moveToInventory = async (item) => {
    try {
      await updateMaterial({
        sessionToken,
        id: item.id,
        isWishlist: false,
        quantity: Math.max(1, item.quantity || 1),
        lastPurchased: Date.now(),
      })
      toast.success(`Moved ${item.name} to supplies`)
    } catch {
      toast.error('Could not move item')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingItem) return
    try {
      await removeMaterial({ sessionToken, id: deletingItem.id })
      toast.success('Item removed')
      setDeletingItem(null)
    } catch {
      toast.error('Could not remove item')
    }
  }

  const getSearchUrl = (item, supplier) => {
    const term = encodeURIComponent(`${item.brand || ''} ${item.name}`.trim())
    return `${supplier.url}${term}`
  }

  const previewSwatch = resolvePigmentColor(formData.colorCode)

  return (
    <div>
      <header className="page-header">
        <h1 className="page-header__title">Materials</h1>
        <div className="page-header__actions">
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            {activeTab === 'inventory' ? 'Add supply' : 'Add to wishlist'}
          </button>
        </div>
      </header>

      <section className="summary-bar" aria-label="Materials summary">
        <div className="summary-item">
          <span className="summary-item__value">{stats.totalUnits}</span>
          <span className="summary-item__label">{inventory.length} products</span>
        </div>
        <div className="summary-item">
          <span className="summary-item__value">{formatCurrency(stats.totalValue)}</span>
          <span className="summary-item__label">Inventory value</span>
        </div>
        <div className="summary-item">
          <span className="summary-item__value">{stats.lowStock.length}</span>
          <span className={`summary-item__label ${stats.lowStock.length > 0 ? 'alert' : ''}`}>Low stock</span>
        </div>
        <div className="summary-item">
          <span className="summary-item__value">{wishlist.length}</span>
          <span className="summary-item__label">Wishlist ({formatCurrency(stats.wishlistValue)})</span>
        </div>
      </section>

      {stats.lowStock.length > 0 && activeTab === 'inventory' && (
        <div className="notice-line">
          <span>
            <strong>{stats.lowStock.length} low stock:</strong>{' '}
            {stats.lowStock.slice(0, 3).map((i) => i.name).join(', ')}
            {stats.lowStock.length > 3 ? ` +${stats.lowStock.length - 3} more` : ''}
          </span>
          <button
            type="button"
            className="btn-text"
            onClick={() => setShowLowStockOnly((prev) => !prev)}
          >
            {showLowStockOnly ? 'Show all' : 'Filter low stock'}
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inventory'}
            className={`tab ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('inventory')
              setShowLowStockOnly(false)
            }}
          >
            My supplies <span className="tab__count">{inventory.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'wishlist'}
            className={`tab ${activeTab === 'wishlist' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('wishlist')
              setShowLowStockOnly(false)
            }}
          >
            Wishlist <span className="tab__count">{wishlist.length}</span>
          </button>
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
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.key} value={cat.key}>{cat.label}</option>
            ))}
          </select>
          <select
            className="toolbar__select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort materials"
          >
            <option value="low-stock">Low stock first</option>
            <option value="name">Name</option>
            <option value="value">Total value</option>
            <option value="category">Category</option>
          </select>
        </div>
      </div>

      {filteredList.length === 0 ? (
        <div className="empty-state">
          <h3>
            {currentList.length === 0
              ? activeTab === 'inventory'
                ? 'No supplies yet'
                : 'Wishlist is empty'
              : 'No matching supplies'}
          </h3>
          {currentList.length === 0 && (
            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              {activeTab === 'inventory' ? 'Add supply' : 'Add to wishlist'}
            </button>
          )}
        </div>
      ) : (
        <div className="ledger">
          {filteredList.map((item) => {
            const cat = CATEGORIES.find((c) => c.key === item.category) || CATEGORIES[4]
            const lowStock = activeTab === 'inventory' && isLowStock(item)
            const swatchHex = resolvePigmentColor(item.color) || resolvePigmentColor(item.name)

            return (
              <div key={item.id} className="ledger-row">
                <div className="ledger-row__main">
                  <div className="ledger-row__title-line">
                    {swatchHex && (
                      <span
                        className="pigment-swatch"
                        style={{ backgroundColor: swatchHex }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="ledger-row__title">{item.name}</span>
                    {item.brand && <span className="tag">{item.brand}</span>}
                    {lowStock && (
                      <span className="status-inline soon">
                        <span className="status-dot in-progress" />
                        Low stock
                      </span>
                    )}
                  </div>
                  <div className="ledger-row__meta">
                    <span>{cat.label}</span>
                    {item.unit && <span>{item.unit}</span>}
                    {item.price != null && (
                      <span>
                        {formatCurrency(item.price)}
                        {activeTab === 'inventory' && item.quantity > 1
                          ? ` (${formatCurrency(item.price * item.quantity)})`
                          : ''}
                      </span>
                    )}
                    {item.lastPurchased && <span>{formatDate(item.lastPurchased)}</span>}
                  </div>
                  {item.notes && (
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-subtle)', marginTop: 4 }}>
                      {item.notes}
                    </div>
                  )}
                </div>

                <div className="ledger-row__actions">
                  {activeTab === 'inventory' && (
                    <div className="qty-stepper" aria-label={`Quantity for ${item.name}`}>
                      <button
                        type="button"
                        onClick={() => updateQty(item, -1)}
                        disabled={(item.quantity ?? 0) <= 0}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className={lowStock ? 'low' : ''}>{item.quantity ?? 0}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item, 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  )}

                  <div className="popover-wrap" ref={openBuyMenuId === item.id ? buyMenuRef : null}>
                    <button
                      type="button"
                      className="btn-text"
                      aria-expanded={openBuyMenuId === item.id}
                      onClick={() => setOpenBuyMenuId((prev) => (prev === item.id ? null : item.id))}
                    >
                      Order
                    </button>
                    {openBuyMenuId === item.id && (
                      <div className="popover-menu down" role="menu">
                        <div className="popover-menu__header">Order from</div>
                        {item.purchaseUrl && (
                          <a
                            href={item.purchaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="popover-menu__item"
                            onClick={() => setOpenBuyMenuId(null)}
                          >
                            Saved link
                          </a>
                        )}
                        {SUPPLIERS.map((s) => (
                          <a
                            key={s.name}
                            href={getSearchUrl(item, s)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="popover-menu__item"
                            onClick={() => setOpenBuyMenuId(null)}
                          >
                            {s.name}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {activeTab === 'wishlist' && (
                    <button
                      type="button"
                      className="btn-text"
                      style={{ color: 'var(--viridian)', fontWeight: 500 }}
                      onClick={() => moveToInventory(item)}
                    >
                      Purchased
                    </button>
                  )}

                  <button type="button" className="btn-text" onClick={() => openEditModal(item)}>Edit</button>
                  <button type="button" className="btn-text danger" onClick={() => setDeletingItem(item)}>Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && !isSaving && setShowModal(false)}
        >
          <div className="modal modal-wide">
            <header className="modal-header">
              <h2 className="modal-title">
                {editingItem ? 'Edit material' : activeTab === 'wishlist' ? 'Add to wishlist' : 'Add supply'}
              </h2>
              <button type="button" className="modal-close" onClick={() => setShowModal(false)} disabled={isSaving} aria-label="Close">
                <X size={16} />
              </button>
            </header>

            <form onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="mat-name">Item name</label>
                  <input
                    id="mat-name"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Ultramarine Blue"
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="mat-cat">Category</label>
                  <select
                    id="mat-cat"
                    className="form-select"
                    value={formData.category}
                    onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label className="form-label" htmlFor="mat-brand">Brand</label>
                  <select
                    id="mat-brand"
                    className="form-select"
                    value={formData.brand}
                    onChange={(e) => setFormData((p) => ({ ...p, brand: e.target.value }))}
                  >
                    <option value="">Select brand</option>
                    {PAINT_BRANDS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="mat-color">
                    Pigment / color{' '}
                    {previewSwatch && (
                      <span className="pigment-swatch" style={{ backgroundColor: previewSwatch, marginLeft: 4 }} />
                    )}
                  </label>
                  <input
                    id="mat-color"
                    className="form-input"
                    value={formData.colorCode}
                    onChange={(e) => setFormData((p) => ({ ...p, colorCode: e.target.value }))}
                    placeholder="e.g., Cadmium Red or #D12622"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="mat-size">Size / unit</label>
                  <input
                    id="mat-size"
                    className="form-input"
                    value={formData.size}
                    onChange={(e) => setFormData((p) => ({ ...p, size: e.target.value }))}
                    placeholder="e.g., 37ml, 16oz"
                  />
                </div>
              </div>

              {activeTab === 'inventory' && !editingItem?.isWishlist && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="mat-qty">Quantity</label>
                    <input
                      id="mat-qty"
                      type="number"
                      min="0"
                      className="form-input"
                      value={formData.quantity}
                      onChange={(e) => setFormData((p) => ({ ...p, quantity: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="mat-min">Low stock alert at</label>
                    <input
                      id="mat-min"
                      type="number"
                      min="0"
                      className="form-input"
                      value={formData.lowStockThreshold}
                      onChange={(e) => setFormData((p) => ({ ...p, lowStockThreshold: e.target.value }))}
                    />
                  </div>
                </div>
              )}

              <div className="form-section-title">Cost & sourcing</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="mat-cost">Unit price ($)</label>
                  <input
                    id="mat-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    placeholder="0.00"
                    value={formData.cost}
                    onChange={(e) => setFormData((p) => ({ ...p, cost: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="mat-date">Purchase date</label>
                  <input
                    id="mat-date"
                    type="date"
                    className="form-input"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData((p) => ({ ...p, purchaseDate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="mat-url">Saved purchase URL</label>
                <input
                  id="mat-url"
                  type="url"
                  className="form-input"
                  placeholder="https://..."
                  value={formData.purchaseLink}
                  onChange={(e) => setFormData((p) => ({ ...p, purchaseLink: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="mat-notes">Notes</label>
                <textarea
                  id="mat-notes"
                  className="form-textarea"
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowModal(false)} disabled={isSaving}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSaving}>
                  {isSaving ? 'Saving...' : editingItem ? 'Save changes' : 'Add item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title={`Remove "${deletingItem?.name || 'item'}"?`}
        message="This permanently removes the supply from your studio list."
        confirmLabel="Remove"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  )
}

export default Materials
