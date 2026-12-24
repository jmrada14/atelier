import { createContext, useContext, useMemo, useCallback } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useAuth } from './AuthContext'
import { daysSince } from '../utils/dateUtils'

const CollectorContext = createContext(null)

export function CollectorProvider({ children }) {
  const { sessionToken } = useAuth()

  const collectors = useQuery(
    api.collectors.list,
    sessionToken ? { sessionToken } : 'skip'
  ) || []

  const reminders = useQuery(
    api.reminders.list,
    sessionToken ? { sessionToken } : 'skip'
  ) || []

  const newsletters = useQuery(
    api.newsletters.list,
    sessionToken ? { sessionToken } : 'skip'
  ) || []

  const createCollector = useMutation(api.collectors.create)
  const updateCollectorMutation = useMutation(api.collectors.update)
  const removeCollector = useMutation(api.collectors.remove)
  const markContactedMutation = useMutation(api.collectors.markContacted)

  const createReminder = useMutation(api.reminders.create)
  const updateReminderMutation = useMutation(api.reminders.update)
  const removeReminder = useMutation(api.reminders.remove)
  const completeReminderMutation = useMutation(api.reminders.complete)

  const saveNewsletterMutation = useMutation(api.newsletters.save)
  const removeNewsletter = useMutation(api.newsletters.remove)
  const markNewsletterSentMutation = useMutation(api.newsletters.markSent)

  const addCollector = useCallback(async (collector) => {
    const result = await createCollector({
      sessionToken,
      name: collector.name.trim(),
      email: collector.email?.trim() || undefined,
      phone: collector.phone?.trim() || undefined,
      category: collector.category || 'collector',
      company: collector.company?.trim() || undefined,
      location: collector.location?.trim() || undefined,
      website: collector.website?.trim() || undefined,
      instagram: collector.instagram?.trim() || undefined,
      notes: collector.notes?.trim() || undefined,
    })
    return { id: result.id, ...collector }
  }, [createCollector, sessionToken])

  const updateCollector = useCallback(async (id, updates) => {
    await updateCollectorMutation({
      sessionToken,
      id,
      ...(updates.name !== undefined && { name: updates.name.trim() }),
      ...(updates.email !== undefined && { email: updates.email.trim() }),
      ...(updates.phone !== undefined && { phone: updates.phone.trim() }),
      ...(updates.category !== undefined && { category: updates.category }),
      ...(updates.company !== undefined && { company: updates.company.trim() }),
      ...(updates.location !== undefined && { location: updates.location.trim() }),
      ...(updates.website !== undefined && { website: updates.website.trim() }),
      ...(updates.instagram !== undefined && { instagram: updates.instagram.trim() }),
      ...(updates.notes !== undefined && { notes: updates.notes.trim() }),
      ...(updates.lastContactedAt !== undefined && { lastContactedAt: updates.lastContactedAt }),
    })
  }, [updateCollectorMutation, sessionToken])

  const deleteCollector = useCallback(async (id) => {
    await removeCollector({ sessionToken, id })
  }, [removeCollector, sessionToken])

  const markContacted = useCallback(async (id) => {
    await markContactedMutation({ sessionToken, id })
  }, [markContactedMutation, sessionToken])

  const addReminder = useCallback(async (reminder) => {
    const result = await createReminder({
      sessionToken,
      title: reminder.title.trim(),
      description: reminder.description?.trim() || undefined,
      dueDate: reminder.dueDate,
      collectorIds: reminder.collectorIds || [],
      recurring: reminder.recurring || 'none',
    })
    return { id: result.id, ...reminder }
  }, [createReminder, sessionToken])

  const updateReminder = useCallback(async (id, updates) => {
    await updateReminderMutation({
      sessionToken,
      id,
      ...updates,
    })
  }, [updateReminderMutation, sessionToken])

  const deleteReminder = useCallback(async (id) => {
    await removeReminder({ sessionToken, id })
  }, [removeReminder, sessionToken])

  const completeReminder = useCallback(async (id) => {
    await completeReminderMutation({ sessionToken, id })
  }, [completeReminderMutation, sessionToken])

  const saveNewsletter = useCallback(async (newsletter) => {
    const result = await saveNewsletterMutation({
      sessionToken,
      id: newsletter.id || undefined,
      subject: newsletter.subject || '',
      body: newsletter.body || '',
      recipientIds: newsletter.recipientIds || [],
    })
    return { id: result.id, ...newsletter }
  }, [saveNewsletterMutation, sessionToken])

  const deleteNewsletter = useCallback(async (id) => {
    await removeNewsletter({ sessionToken, id })
  }, [removeNewsletter, sessionToken])

  const markNewsletterSent = useCallback(async (id) => {
    await markNewsletterSentMutation({ sessionToken, id })
  }, [markNewsletterSentMutation, sessionToken])

  const getCollectorsDueForContact = useCallback((daysThreshold = 90) => {
    return collectors.filter((c) => {
      if (!c.lastContactedAt) return true
      const days = daysSince(c.lastContactedAt)
      return days !== null && days > daysThreshold
    })
  }, [collectors])

  const value = useMemo(() => ({
    collectors,
    reminders,
    newsletters,
    addCollector,
    updateCollector,
    deleteCollector,
    markContacted,
    addReminder,
    updateReminder,
    deleteReminder,
    completeReminder,
    saveNewsletter,
    deleteNewsletter,
    markNewsletterSent,
    getCollectorsDueForContact,
  }), [
    collectors,
    reminders,
    newsletters,
    addCollector,
    updateCollector,
    deleteCollector,
    markContacted,
    addReminder,
    updateReminder,
    deleteReminder,
    completeReminder,
    saveNewsletter,
    deleteNewsletter,
    markNewsletterSent,
    getCollectorsDueForContact,
  ])

  return (
    <CollectorContext.Provider value={value}>
      {children}
    </CollectorContext.Provider>
  )
}

export function useCollectors() {
  const context = useContext(CollectorContext)
  if (!context) {
    throw new Error('useCollectors must be used within a CollectorProvider')
  }
  return context
}
