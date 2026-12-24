import { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from 'convex/react'
import {
  Search,
  Brush,
  Frame,
  Palette,
  Users,
  Bell,
  Mail,
  Compass,
  Settings,
  ArrowRight,
} from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'

const NAV_COMMANDS = [
  { id: 'nav-studio', title: 'Studio (Works in Progress)', meta: 'Page', path: '/', icon: Brush },
  { id: 'nav-inventory', title: 'Art Inventory', meta: 'Page', path: '/inventory', icon: Frame },
  { id: 'nav-materials', title: 'Materials & Supplies', meta: 'Page', path: '/materials', icon: Palette },
  { id: 'nav-contacts', title: 'Collectors & Contacts', meta: 'Page', path: '/collectors', icon: Users },
  { id: 'nav-reminders', title: 'Outreach Reminders', meta: 'Page', path: '/reminders', icon: Bell },
  { id: 'nav-newsletter', title: 'Studio Newsletter', meta: 'Page', path: '/newsletter', icon: Mail },
  { id: 'nav-calls', title: 'Open Calls Finder', meta: 'Page', path: '/open-calls', icon: Compass },
]

function CommandPalette({ open, onClose, onOpenSettings }) {
  const navigate = useNavigate()
  const { sessionToken } = useAuth()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)

  const pieces = useQuery(api.pieces.list, open && sessionToken ? { sessionToken } : 'skip') || []
  const artworks = useQuery(api.artworks.list, open && sessionToken ? { sessionToken } : 'skip') || []
  const collectors = useQuery(api.collectors.list, open && sessionToken ? { sessionToken } : 'skip') || []
  const materials = useQuery(api.materials.list, open && sessionToken ? { sessionToken } : 'skip') || []

  useEffect(() => {
    if (open) {
      setQuery('')
      setSelectedIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const items = []

    const navMatches = NAV_COMMANDS.filter(
      (n) => !q || n.title.toLowerCase().includes(q)
    )
    navMatches.forEach((n) =>
      items.push({ ...n, group: 'Navigate', action: () => navigate(n.path) })
    )

    if (!q || 'settings profile account theme password'.includes(q)) {
      items.push({
        id: 'act-settings',
        title: 'Studio Profile & Settings',
        meta: 'Action',
        icon: Settings,
        group: 'Navigate',
        action: () => onOpenSettings?.(),
      })
    }

    if (q) {
      pieces
        .filter((p) => (p.title || '').toLowerCase().includes(q) || (p.medium || '').toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((p) =>
          items.push({
            id: `piece-${p.id}`,
            title: p.title,
            meta: p.status === 'in-progress' ? 'In progress' : p.status === 'completed' ? 'Completed' : 'Not started',
            icon: Brush,
            group: 'Works in Progress',
            action: () => navigate('/'),
          })
        )

      artworks
        .filter((a) => (a.title || '').toLowerCase().includes(q) || (a.medium || '').toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((a) =>
          items.push({
            id: `art-${a.id}`,
            title: a.title,
            meta: a.medium || 'Artwork',
            icon: Frame,
            group: 'Inventory',
            action: () => navigate('/inventory'),
          })
        )

      collectors
        .filter(
          (c) =>
            (c.name || '').toLowerCase().includes(q) ||
            (c.email || '').toLowerCase().includes(q) ||
            (c.company || '').toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((c) =>
          items.push({
            id: `col-${c.id}`,
            title: c.name,
            meta: c.category || 'Contact',
            icon: Users,
            group: 'Contacts',
            action: () => navigate('/collectors'),
          })
        )

      materials
        .filter((m) => (m.name || '').toLowerCase().includes(q) || (m.brand || '').toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((m) =>
          items.push({
            id: `mat-${m.id}`,
            title: m.name,
            meta: m.isWishlist ? 'Wishlist' : `${m.quantity ?? 0} in stock`,
            icon: Palette,
            group: 'Materials',
            action: () => navigate('/materials'),
          })
        )
    }

    return items
  }, [query, pieces, artworks, collectors, materials, navigate, onOpenSettings])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((i) => Math.min(results.length - 1, i + 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((i) => Math.max(0, i - 1))
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault()
        results[selectedIndex].action()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, results, selectedIndex, onClose])

  if (!open) return null

  const groups = []
  results.forEach((item, idx) => {
    let group = groups.find((g) => g.name === item.group)
    if (!group) {
      group = { name: item.group, items: [] }
      groups.push(group)
    }
    group.items.push({ ...item, flatIndex: idx })
  })

  return (
    <div
      className="cmd-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="cmd-dialog">
        <div className="cmd-input-row">
          <Search size={18} />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            placeholder="Jump to a page or search pieces, artworks, contacts, supplies..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmd-results">
          {results.length === 0 ? (
            <div className="cmd-empty">No matching pages or studio records found.</div>
          ) : (
            groups.map((group) => (
              <div key={group.name}>
                <div className="cmd-group-label">{group.name}</div>
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`cmd-item ${item.flatIndex === selectedIndex ? 'selected' : ''}`}
                      onMouseEnter={() => setSelectedIndex(item.flatIndex)}
                      onClick={() => {
                        item.action()
                        onClose()
                      }}
                    >
                      <Icon size={16} />
                      <span className="cmd-item__title">{item.title}</span>
                      <span className="cmd-item__meta">{item.meta}</span>
                      <ArrowRight size={13} />
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default CommandPalette
