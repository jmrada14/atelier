import { useState, useEffect, useMemo } from 'react'
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom'
import { useQuery } from 'convex/react'
import { Search, Menu, X } from 'lucide-react'
import { api } from '../convex/_generated/api'
import { useAuth } from './context/AuthContext'
import { useTheme } from './context/ThemeContext'
import { useCollectors } from './context/CollectorContext'
import { isOverdue } from './utils/dateUtils'
import ProtectedRoute from './components/ProtectedRoute'
import DataMigration from './components/DataMigration'
import CommandPalette from './components/CommandPalette'
import SettingsModal from './components/SettingsModal'
import Dashboard from './pages/Dashboard'
import Materials from './pages/Materials'
import Inventory from './pages/Inventory'
import Collectors from './pages/Collectors'
import Reminders from './pages/Reminders'
import Newsletter from './pages/Newsletter'
import OpenCallsFinder from './pages/OpenCallsFinder'
import Login from './pages/Login'
import Signup from './pages/Signup'

function App() {
  const location = useLocation()
  const { user, isAuthenticated, logout, isLoading, sessionToken } = useAuth()
  const { resolvedTheme, toggleTheme } = useTheme()
  const { reminders } = useCollectors()

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const pieces = useQuery(
    api.pieces.list,
    isAuthenticated && sessionToken ? { sessionToken } : 'skip'
  ) || []

  const materials = useQuery(
    api.materials.list,
    isAuthenticated && sessionToken ? { sessionToken } : 'skip'
  ) || []

  const activePiecesCount = useMemo(
    () => pieces.filter((p) => p.status !== 'completed').length,
    [pieces]
  )
  const lowStockCount = useMemo(
    () => materials.filter((m) => !m.isWishlist && (m.quantity ?? 0) <= (m.minQuantity ?? 1)).length,
    [materials]
  )
  const overdueRemindersCount = useMemo(
    () => reminders.filter((r) => !r.completed && isOverdue(r.dueDate)).length,
    [reminders]
  )

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const handleKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (!isAuthenticated) return
        e.preventDefault()
        setCommandOpen((prev) => !prev)
      } else if (e.key === 'Escape') {
        setDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isAuthenticated])

  if (isLoading) {
    return (
      <div className="auth-loading">
        <div className="loading-spinner" />
        <p>Opening studio...</p>
      </div>
    )
  }

  if (location.pathname === '/login' || location.pathname === '/signup') {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Routes>
    )
  }

  const navGroups = [
    {
      label: 'Practice',
      links: [
        { to: '/', label: 'Studio', count: activePiecesCount || null },
        { to: '/inventory', label: 'Inventory' },
        { to: '/materials', label: 'Materials', count: lowStockCount || null, tone: 'warn' },
      ],
    },
    {
      label: 'Outreach',
      links: [
        { to: '/collectors', label: 'Contacts' },
        { to: '/reminders', label: 'Reminders', count: overdueRemindersCount || null, tone: 'alert' },
        { to: '/newsletter', label: 'Newsletter' },
      ],
    },
    {
      label: 'Opportunities',
      links: [{ to: '/open-calls', label: 'Open Calls' }],
    },
  ]

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)

  return (
    <div className="studio-shell">
      <header className="mobile-topbar no-print">
        <Link to="/" className="mobile-topbar__brand">Atelier</Link>
        <div className="mobile-topbar__actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setCommandOpen(true)}
            aria-label="Search studio"
          >
            <Search size={17} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>
        </div>
      </header>

      <div
        className={`drawer-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`sidebar no-print ${drawerOpen ? 'open' : ''}`} aria-label="Studio navigation">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Link to="/" className="sidebar__brand">
            <span className="sidebar__title">Atelier</span>
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm sidebar__close-mobile"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar__nav">
          {navGroups.map((group) => (
            <div key={group.label} className="sidebar__group">
              <div className="sidebar__group-label">{group.label}</div>
              {group.links.map(({ to, label, count, tone }) => (
                <Link
                  key={to}
                  to={to}
                  className={`sidebar__link ${isActive(to) ? 'active' : ''}`}
                >
                  <span>{label}</span>
                  {count ? <span className={`sidebar__count ${tone || ''}`}>{count}</span> : null}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        {isAuthenticated && (
          <div className="sidebar__footer">
            <div className="sidebar__user-name">{user?.name}</div>
            <button
              type="button"
              className="sidebar__util"
              onClick={() => {
                setDrawerOpen(false)
                setCommandOpen(true)
              }}
            >
              <span>Search</span>
              <span className="kbd">⌘K</span>
            </button>
            <button type="button" className="sidebar__util" onClick={toggleTheme}>
              <span>{resolvedTheme === 'dark' ? 'Daylight' : 'Darkroom'}</span>
            </button>
            <button
              type="button"
              className="sidebar__util"
              onClick={() => {
                setDrawerOpen(false)
                setSettingsOpen(true)
              }}
            >
              <span>Settings</span>
            </button>
            <button type="button" className="sidebar__util" onClick={logout}>
              <span>Sign out</span>
            </button>
          </div>
        )}
      </aside>

      <main className="studio-main">
        <div className="studio-content">
          <Routes>
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/inventory" element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
            <Route path="/materials" element={<ProtectedRoute><Materials /></ProtectedRoute>} />
            <Route path="/collectors" element={<ProtectedRoute><Collectors /></ProtectedRoute>} />
            <Route path="/reminders" element={<ProtectedRoute><Reminders /></ProtectedRoute>} />
            <Route path="/newsletter" element={<ProtectedRoute><Newsletter /></ProtectedRoute>} />
            <Route path="/open-calls" element={<ProtectedRoute><OpenCallsFinder /></ProtectedRoute>} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>

      {isAuthenticated && (
        <nav className="mobile-bottom-nav no-print" aria-label="Quick navigation">
          <Link to="/" className={`mobile-bottom-nav__item ${isActive('/') ? 'active' : ''}`}>Studio</Link>
          <Link to="/inventory" className={`mobile-bottom-nav__item ${isActive('/inventory') ? 'active' : ''}`}>Inventory</Link>
          <Link to="/materials" className={`mobile-bottom-nav__item ${isActive('/materials') ? 'active' : ''}`}>Materials</Link>
          <Link to="/collectors" className={`mobile-bottom-nav__item ${isActive('/collectors') ? 'active' : ''}`}>Contacts</Link>
          <button type="button" className="mobile-bottom-nav__item" onClick={() => setDrawerOpen(true)}>More</button>
        </nav>
      )}

      {isAuthenticated && (
        <>
          <CommandPalette
            open={commandOpen}
            onClose={() => setCommandOpen(false)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
          <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
          <DataMigration />
        </>
      )}
    </div>
  )
}

export default App
