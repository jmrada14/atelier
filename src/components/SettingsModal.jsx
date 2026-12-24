import { useState, useEffect } from 'react'
import { X, Sun, Moon, Monitor } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import LocationInput from './LocationInput'

const MEDIUM_OPTIONS = [
  'Painting', 'Drawing', 'Sculpture', 'Photography', 'Mixed Media',
  'Digital Art', 'Video', 'Installation', 'Performance', 'Printmaking',
  'Ceramics', 'Textile', 'Fiber', 'Glass', 'Metal', 'Wood',
]

function SettingsModal({ open, onClose }) {
  const { user, updateProfile, changePassword } = useAuth()
  const { theme, setTheme } = useTheme()
  const toast = useToast()

  const [tab, setTab] = useState('profile')
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [careerStage, setCareerStage] = useState('')
  const [mediums, setMediums] = useState([])
  const [themes, setThemes] = useState('')
  const [maxEntryFee, setMaxEntryFee] = useState('')
  const [preferNoFee, setPreferNoFee] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    if (!open || !user) return
    setName(user.name || '')
    setLocation(user.artistProfile?.location || '')
    setCareerStage(user.artistProfile?.careerStage || '')
    setMediums(user.artistProfile?.mediums || [])
    setThemes((user.artistProfile?.themes || []).join(', '))
    setMaxEntryFee(
      user.artistProfile?.maxEntryFee != null ? String(user.artistProfile.maxEntryFee) : ''
    )
    setPreferNoFee(Boolean(user.artistProfile?.preferNoFee))
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setPasswordError('')
  }, [open, user])

  useEffect(() => {
    if (!open) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  const toggleMedium = (m) => {
    setMediums((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]))
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Name cannot be empty.')
      return
    }
    setSavingProfile(true)
    const parsedFee = maxEntryFee.trim() === '' ? null : Number(maxEntryFee)
    const result = await updateProfile({
      name: name.trim(),
      artistProfile: {
        mediums,
        location: location.trim(),
        careerStage,
        themes: themes.split(',').map((t) => t.trim()).filter(Boolean),
        maxEntryFee: Number.isFinite(parsedFee) ? parsedFee : null,
        preferNoFee,
      },
    })
    setSavingProfile(false)
    if (result.success) {
      toast.success('Studio profile saved')
      onClose()
    } else {
      toast.error(result.error || 'Could not update profile')
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPasswordError('')
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.')
      return
    }
    setSavingPassword(true)
    const result = await changePassword({ currentPassword, newPassword })
    setSavingPassword(false)
    if (result.success) {
      toast.success('Password updated')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } else {
      setPasswordError(result.error || 'Could not update password')
    }
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal modal-wide">
        <header className="modal-header">
          <div>
            <h2 className="modal-title" id="settings-title">Studio Settings</h2>
            <p className="modal-subtitle">{user?.email}</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </header>

        <div className="tabs" style={{ marginBottom: 'var(--space-6)', display: 'flex' }}>
          <button
            type="button"
            className={`tab ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
          >
            Profile
          </button>
          <button
            type="button"
            className={`tab ${tab === 'appearance' ? 'active' : ''}`}
            onClick={() => setTab('appearance')}
          >
            Appearance
          </button>
          <button
            type="button"
            className={`tab ${tab === 'security' ? 'active' : ''}`}
            onClick={() => setTab('security')}
          >
            Password
          </button>
        </div>

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="settings-name">Artist / Studio Name</label>
                <input
                  id="settings-name"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="settings-stage">Career Stage</label>
                <select
                  id="settings-stage"
                  className="form-select"
                  value={careerStage}
                  onChange={(e) => setCareerStage(e.target.value)}
                >
                  <option value="">Any career stage</option>
                  <option value="emerging">Emerging</option>
                  <option value="mid-career">Mid-career</option>
                  <option value="established">Established</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Location</label>
                <LocationInput
                  value={location}
                  onChange={setLocation}
                  placeholder="e.g., Brooklyn, NY"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="settings-max-fee">Max Open Call Fee ($)</label>
                <input
                  id="settings-max-fee"
                  type="number"
                  min="0"
                  className="form-input"
                  placeholder="Leave blank for any fee"
                  value={maxEntryFee}
                  onChange={(e) => setMaxEntryFee(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={preferNoFee}
                  onChange={(e) => setPreferNoFee(e.target.checked)}
                />
                Prioritize free / no-fee open calls
              </label>
            </div>

            <div className="form-group">
              <label className="form-label">Primary Mediums</label>
              <div className="medium-chip-grid">
                {MEDIUM_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`medium-chip ${mediums.includes(m) ? 'selected' : ''}`}
                    onClick={() => toggleMedium(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="settings-themes">Themes & Interests</label>
              <input
                id="settings-themes"
                className="form-input"
                placeholder="abstract, landscape, figurative (comma separated)"
                value={themes}
                onChange={(e) => setThemes(e.target.value)}
              />
            </div>

            <div className="form-actions">
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>
        )}

        {tab === 'appearance' && (
          <div className="form-group">
            <label className="form-label">Studio Lighting</label>
            <p className="form-hint" style={{ marginBottom: 'var(--space-2)' }}>
              North Light keeps neutral gesso tones for color accuracy. Darkroom reduces glare in low light.
            </p>
            <div className="type-picker">
              {[
                { key: 'light', label: 'Daylight', icon: Sun },
                { key: 'dark', label: 'Darkroom', icon: Moon },
                { key: 'system', label: 'System', icon: Monitor },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  className={`type-picker__option ${theme === key ? 'selected' : ''}`}
                  onClick={() => setTheme(key)}
                >
                  <Icon size={14} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
            </div>
          </div>
        )}

        {tab === 'security' && (
          <form onSubmit={handlePasswordChange}>
            {passwordError && (
              <div className="auth-error">{passwordError}</div>
            )}
            <div className="form-group">
              <label className="form-label" htmlFor="curr-pw">Current password</label>
              <input
                id="curr-pw"
                type="password"
                className="form-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="new-pw">New password</label>
              <input
                id="new-pw"
                type="password"
                className="form-input"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="confirm-pw">Confirm new password</label>
              <input
                id="confirm-pw"
                type="password"
                className="form-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
            <div className="form-actions">
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

export default SettingsModal
