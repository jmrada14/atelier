import { useState, useEffect } from 'react'
import { useMutation } from 'convex/react'
import { UploadCloud } from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'

const STORAGE_KEYS = {
  artworks: 'artworks',
  materials: 'artInventory',
  wishlist: 'artWishlist',
  pieces: 'atelier-pieces',
  collectors: 'atelier_collectors',
  reminders: 'atelier_reminders',
  newsletters: 'atelier_newsletters',
  migrationComplete: 'atelier_migration_complete',
}

function parseLocalStorageData(key) {
  try {
    const data = localStorage.getItem(key)
    if (!data) return null
    const parsed = JSON.parse(data)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function DataMigration({ onComplete }) {
  const { sessionToken } = useAuth()
  const [migrationStatus, setMigrationStatus] = useState('checking')
  const [progress, setProgress] = useState({ current: 0, total: 0, currentType: '' })
  const [dataSummary, setDataSummary] = useState(null)
  const [error, setError] = useState(null)

  const batchImportArtworks = useMutation(api.artworks.batchImport)
  const batchImportMaterials = useMutation(api.materials.batchImport)
  const batchImportPieces = useMutation(api.pieces.batchImport)
  const batchImportCollectors = useMutation(api.collectors.batchImport)
  const batchImportReminders = useMutation(api.reminders.batchImport)
  const batchImportNewsletters = useMutation(api.newsletters.batchImport)

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEYS.migrationComplete) === 'true') {
        setMigrationStatus('complete')
        return
      }
      const summary = {
        artworks: parseLocalStorageData(STORAGE_KEYS.artworks),
        materials: parseLocalStorageData(STORAGE_KEYS.materials),
        wishlist: parseLocalStorageData(STORAGE_KEYS.wishlist),
        pieces: parseLocalStorageData(STORAGE_KEYS.pieces),
        collectors: parseLocalStorageData(STORAGE_KEYS.collectors),
        reminders: parseLocalStorageData(STORAGE_KEYS.reminders),
        newsletters: parseLocalStorageData(STORAGE_KEYS.newsletters),
      }
      const totalItems = Object.values(summary).reduce((sum, arr) => sum + (arr?.length || 0), 0)
      if (totalItems === 0) {
        setMigrationStatus('complete')
        localStorage.setItem(STORAGE_KEYS.migrationComplete, 'true')
        return
      }
      setDataSummary(summary)
      setMigrationStatus('available')
    } catch {
      setMigrationStatus('complete')
    }
  }, [])

  const startMigration = async () => {
    if (!sessionToken || !dataSummary) return
    setMigrationStatus('migrating')
    setError(null)

    try {
      const totalItems = Object.values(dataSummary).reduce((sum, arr) => sum + (arr?.length || 0), 0)
      let currentProgress = 0
      setProgress({ current: 0, total: totalItems, currentType: '' })

      if (dataSummary.artworks?.length) {
        setProgress((p) => ({ ...p, currentType: 'Artworks' }))
        await batchImportArtworks({
          sessionToken,
          artworks: dataSummary.artworks.map((a) => ({
            title: a.title || 'Untitled',
            medium: a.medium || 'Unknown',
            yearCompleted: a.yearCompleted ? Number(a.yearCompleted) : undefined,
            price: a.price != null ? Number(a.price) : undefined,
            location: a.location || undefined,
            thumbnailUrl: a.thumbnailUrl || undefined,
            highResUrl: a.highResUrl || undefined,
            archived: Boolean(a.archived),
            dimensions: a.dimensions || undefined,
            notes: a.notes || undefined,
          })),
        })
        currentProgress += dataSummary.artworks.length
        setProgress((p) => ({ ...p, current: currentProgress }))
      }

      const allMaterials = [
        ...(dataSummary.materials || []).map((m) => ({ ...m, isWishlist: false })),
        ...(dataSummary.wishlist || []).map((m) => ({ ...m, isWishlist: true })),
      ]
      if (allMaterials.length) {
        setProgress((p) => ({ ...p, currentType: 'Materials' }))
        await batchImportMaterials({
          sessionToken,
          materials: allMaterials.map((m) => ({
            name: m.name || 'Unnamed Material',
            category: m.category || 'other',
            brand: m.brand || undefined,
            color: m.color || m.colorCode || undefined,
            quantity: m.quantity != null ? Number(m.quantity) : 1,
            unit: m.unit || m.size || undefined,
            minQuantity: m.minQuantity ?? m.lowStockThreshold ?? undefined,
            purchaseUrl: m.purchaseUrl || m.link || undefined,
            price: m.price ?? m.cost ?? m.estimatedPrice ?? undefined,
            isWishlist: Boolean(m.isWishlist),
            notes: m.notes || undefined,
          })),
        })
        currentProgress += allMaterials.length
        setProgress((p) => ({ ...p, current: currentProgress }))
      }

      if (dataSummary.pieces?.length) {
        setProgress((p) => ({ ...p, currentType: 'Works in Progress' }))
        await batchImportPieces({
          sessionToken,
          pieces: dataSummary.pieces.map((p) => ({
            title: p.title || 'Untitled',
            deadline: p.deadline || undefined,
            status: p.status || 'not-started',
            type: p.type || 'gallery',
            medium: p.medium || undefined,
            dimensions: p.dimensions || undefined,
            notes: (p.notes || [])
              .filter((n) => n?.text)
              .map((n) => ({ text: String(n.text) })),
            images: (p.images || [])
              .filter((i) => i?.url)
              .map((i) => ({ url: String(i.url), caption: i.caption || undefined })),
          })),
        })
        currentProgress += dataSummary.pieces.length
        setProgress((p) => ({ ...p, current: currentProgress }))
      }

      if (dataSummary.collectors?.length) {
        setProgress((p) => ({ ...p, currentType: 'Contacts' }))
        await batchImportCollectors({
          sessionToken,
          collectors: dataSummary.collectors.map((c) => ({
            name: c.name || 'Unknown',
            email: c.email || undefined,
            phone: c.phone || undefined,
            category: c.category || 'collector',
            company: c.company || undefined,
            location: c.location || undefined,
            notes: c.notes || undefined,
            lastContactedAt: typeof c.lastContactedAt === 'number'
              ? c.lastContactedAt
              : c.lastContactedAt
              ? new Date(c.lastContactedAt).getTime() || undefined
              : undefined,
          })),
        })
        currentProgress += dataSummary.collectors.length
        setProgress((p) => ({ ...p, current: currentProgress }))
      }

      if (dataSummary.reminders?.length) {
        setProgress((p) => ({ ...p, currentType: 'Reminders' }))
        await batchImportReminders({
          sessionToken,
          reminders: dataSummary.reminders.map((r) => ({
            title: r.title || 'Reminder',
            description: r.description || undefined,
            dueDate: r.dueDate || undefined,
            completed: Boolean(r.completed),
            recurring: r.recurring || 'none',
            collectorIds: Array.isArray(r.collectorIds) ? r.collectorIds.map(String) : [],
          })),
        })
        currentProgress += dataSummary.reminders.length
        setProgress((p) => ({ ...p, current: currentProgress }))
      }

      if (dataSummary.newsletters?.length) {
        setProgress((p) => ({ ...p, currentType: 'Newsletters' }))
        await batchImportNewsletters({
          sessionToken,
          newsletters: dataSummary.newsletters.map((n) => ({
            subject: n.subject || 'Newsletter',
            body: n.body || '',
            recipientIds: Array.isArray(n.recipientIds)
              ? n.recipientIds.map(String)
              : Array.isArray(n.selectedRecipients)
              ? n.selectedRecipients.map(String)
              : [],
          })),
        })
        currentProgress += dataSummary.newsletters.length
        setProgress((p) => ({ ...p, current: currentProgress }))
      }

      localStorage.setItem(STORAGE_KEYS.migrationComplete, 'true')
      setMigrationStatus('complete')
      onComplete?.()
    } catch (err) {
      setError(err.message || 'Import failed. Try again.')
      setMigrationStatus('error')
    }
  }

  const skipMigration = () => {
    localStorage.setItem(STORAGE_KEYS.migrationComplete, 'true')
    setMigrationStatus('complete')
    onComplete?.()
  }

  if (migrationStatus === 'checking' || migrationStatus === 'complete') {
    return null
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="migration-title">
      <div className="modal">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <div className="empty-state__icon">
            <UploadCloud size={20} />
          </div>
          <div>
            <h2 className="modal-title" id="migration-title">Import studio data</h2>
            <p className="modal-subtitle">We found local records saved in this browser.</p>
          </div>
        </div>

        {migrationStatus === 'available' && dataSummary && (
          <>
            <ul style={{ paddingLeft: '1.25rem', fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)', marginBottom: 'var(--space-5)' }}>
              {dataSummary.artworks?.length > 0 && <li>{dataSummary.artworks.length} artwork{dataSummary.artworks.length !== 1 ? 's' : ''}</li>}
              {(dataSummary.materials?.length > 0 || dataSummary.wishlist?.length > 0) && (
                <li>{(dataSummary.materials?.length || 0) + (dataSummary.wishlist?.length || 0)} material record(s)</li>
              )}
              {dataSummary.pieces?.length > 0 && <li>{dataSummary.pieces.length} work{dataSummary.pieces.length !== 1 ? 's' : ''} in progress</li>}
              {dataSummary.collectors?.length > 0 && <li>{dataSummary.collectors.length} contact{dataSummary.collectors.length !== 1 ? 's' : ''}</li>}
              {dataSummary.reminders?.length > 0 && <li>{dataSummary.reminders.length} reminder{dataSummary.reminders.length !== 1 ? 's' : ''}</li>}
              {dataSummary.newsletters?.length > 0 && <li>{dataSummary.newsletters.length} newsletter draft{dataSummary.newsletters.length !== 1 ? 's' : ''}</li>}
            </ul>
            <div className="form-actions">
              <button type="button" className="btn" onClick={skipMigration}>Start fresh</button>
              <button type="button" className="btn btn-primary" onClick={startMigration}>Import data</button>
            </div>
          </>
        )}

        {migrationStatus === 'migrating' && (
          <div>
            <p className="confirm-dialog__message">
              Importing {progress.currentType || 'records'} ({progress.current} of {progress.total})...
            </p>
            <div className="migration-progress-track">
              <div
                className="migration-progress-fill"
                style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}

        {migrationStatus === 'error' && (
          <>
            <div className="auth-error">{error}</div>
            <div className="form-actions">
              <button type="button" className="btn" onClick={skipMigration}>Skip import</button>
              <button type="button" className="btn btn-primary" onClick={startMigration}>Try again</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default DataMigration
