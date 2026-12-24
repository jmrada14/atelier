import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const mockSaveNewsletter = vi.fn().mockResolvedValue({ id: 'nl-1' })

vi.mock('convex/react', () => ({
  useQuery: () => [],
  useMutation: () => vi.fn().mockResolvedValue({ id: 'mock-id' }),
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    sessionToken: 'mock-token',
    user: { id: 'u-1', name: 'Test Artist', email: 'artist@example.com', artistProfile: null },
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    signup: vi.fn(),
    logout: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  }),
}))

vi.mock('../context/CollectorContext', () => ({
  useCollectors: () => ({
    collectors: [
      { id: 'c-1', name: 'No Email Contact', email: undefined, category: 'collector' },
      { id: 'c-2', name: 'Ada Collector', email: 'ada@example.com', category: 'collector' },
    ],
    reminders: [],
    newsletters: [],
    addCollector: vi.fn(),
    updateCollector: vi.fn(),
    deleteCollector: vi.fn(),
    markContacted: vi.fn(),
    addReminder: vi.fn(),
    updateReminder: vi.fn(),
    deleteReminder: vi.fn(),
    completeReminder: vi.fn(),
    saveNewsletter: mockSaveNewsletter,
    deleteNewsletter: vi.fn(),
    markNewsletterSent: vi.fn(),
    getCollectorsDueForContact: () => [],
  }),
}))

import { ThemeProvider } from '../context/ThemeContext'
import { ToastProvider } from '../context/ToastContext'
import Dashboard from '../pages/Dashboard'
import Inventory from '../pages/Inventory'
import Materials from '../pages/Materials'
import Collectors from '../pages/Collectors'
import Reminders from '../pages/Reminders'
import Newsletter from '../pages/Newsletter'
import OpenCallsFinder from '../pages/OpenCallsFinder'
import Login from '../pages/Login'
import Signup from '../pages/Signup'
import ArtCard from '../components/ArtCard'

function renderWithProviders(ui) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>
  )
}

describe('Atelier pages smoke tests', () => {
  beforeEach(() => {
    mockSaveNewsletter.mockClear()
  })

  it('renders Dashboard, Inventory, Materials, Reminders, OpenCalls, Login, Signup cleanly', () => {
    const pages = [
      [<Dashboard />, /Works in Progress/i],
      [<Inventory />, /Art Inventory/i],
      [<Materials />, /^Materials$/i],
      [<Reminders />, /Outreach Reminders/i],
      [<OpenCallsFinder />, /Open Calls/i],
      [<Login />, /Sign in to Atelier/i],
      [<Signup />, /Create your studio/i],
    ]
    for (const [element, heading] of pages) {
      const { unmount } = renderWithProviders(element)
      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
      unmount()
    }
  })

  it('handles Collectors search safely when a contact has no email', () => {
    renderWithProviders(<Collectors />)
    const search = screen.getByPlaceholderText(/Search name/i)
    fireEvent.change(search, { target: { value: 'ada' } })
    expect(screen.getByText('Ada Collector')).toBeInTheDocument()
    expect(screen.queryByText('No Email Contact')).not.toBeInTheDocument()
  })

  it('renders ArtCard cleanly when price is undefined', () => {
    renderWithProviders(
      <ArtCard
        artwork={{ id: 'a-1', title: 'Untitled', medium: 'Oil on linen', archived: false }}
        onView={vi.fn()}
        onEdit={vi.fn()}
        onArchive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText('Price on inquiry')).toBeInTheDocument()
  })

  it('sends recipientIds when saving a newsletter draft', async () => {
    renderWithProviders(<Newsletter />)
    fireEvent.change(screen.getByLabelText(/Subject line/i), { target: { value: 'Spring Show' } })
    fireEvent.click(screen.getByRole('button', { name: 'All' }))
    fireEvent.click(screen.getByRole('button', { name: /Save draft/i }))
    expect(mockSaveNewsletter).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'Spring Show',
        recipientIds: ['c-2'],
      })
    )
  })
})
