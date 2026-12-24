import { useState, useMemo, useCallback, useEffect } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'
import { CURATED_OPEN_CALLS, DATA_SOURCES } from '../data/curatedOpenCalls'
import {
  calculateRecommendationScore,
  getGoogleCalendarUrl,
  generateICSFile,
} from '../utils/openCallsScoring'

export { DATA_SOURCES }

const defaultPreferences = {
  mediums: [],
  location: '',
  careerStage: '',
  themes: [],
  maxEntryFee: null,
  preferNoFee: false,
}

export const APPLICATION_STATUSES = [
  { value: 'preparing', label: 'Preparing', color: '#526071' },
  { value: 'submitted', label: 'Submitted', color: '#1E3A5F' },
  { value: 'under-review', label: 'Under review', color: '#B5721A' },
  { value: 'accepted', label: 'Accepted', color: '#1F6E56' },
  { value: 'waitlisted', label: 'Waitlisted', color: '#6B4478' },
  { value: 'rejected', label: 'Declined', color: '#B4232C' },
]

function normalizeChecklist(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return []
  return raw.map((entry, idx) => {
    if ('label' in entry) {
      return { id: entry.id || `item-${idx}`, label: entry.label, checked: Boolean(entry.checked) }
    }
    return { id: `legacy-${idx}`, label: entry.item || '', checked: Boolean(entry.completed) }
  })
}

export function useOpenCalls() {
  const { sessionToken, user } = useAuth()

  const savedStates = useQuery(
    api.openCalls.getSavedStates,
    sessionToken ? { sessionToken } : 'skip'
  ) || []

  const customCalls = useQuery(
    api.openCalls.getCustomCalls,
    sessionToken ? { sessionToken } : 'skip'
  ) || []

  const saveCallStateMutation = useMutation(api.openCalls.saveCallState)
  const createCustomCallMutation = useMutation(api.openCalls.createCustomCall)
  const updateCustomCallMutation = useMutation(api.openCalls.updateCustomCall)
  const deleteCustomCallMutation = useMutation(api.openCalls.deleteCustomCall)
  const updatePreferencesMutation = useMutation(api.openCalls.updatePreferences)

  const preferences = useMemo(() => {
    if (!user?.artistProfile) return defaultPreferences
    return { ...defaultPreferences, ...user.artistProfile }
  }, [user])

  const [openCalls, setOpenCalls] = useState(CURATED_OPEN_CALLS)
  const [loading, setLoading] = useState(false)
  const [lastFetched, setLastFetched] = useState(() => new Date().toISOString())

  const enrichedCalls = useMemo(() => {
    const allCalls = [
      ...openCalls,
      ...customCalls.map((c) => ({
        id: c.id,
        title: c.title,
        organization: c.organization,
        location: c.location || 'Unspecified',
        deadline: c.deadline || null,
        entryFee: c.entryFee ?? null,
        description: c.description || '',
        mediums: c.mediums || [],
        theme: c.theme || '',
        eligibility: c.eligibility || '',
        prizes: c.prizes || '',
        url: c.url || '',
        source: 'Custom',
        featured: false,
        type: c.type || 'exhibition',
        isCustom: true,
      })),
    ]

    return allCalls
      .map((call) => {
        const saved = savedStates.find((s) => s.callId === call.id) || {}
        const rec = calculateRecommendationScore(call, preferences)
        return {
          ...call,
          bookmarked: Boolean(saved.bookmarked),
          applied: Boolean(saved.applied),
          hidden: Boolean(saved.hidden),
          notes: saved.notes || '',
          applicationStatus: saved.applicationStatus || null,
          checklist: normalizeChecklist(saved.checklist),
          submissionDate: saved.submissionDate || null,
          ...rec,
        }
      })
      .sort((a, b) => b.score - a.score)
  }, [openCalls, customCalls, savedStates, preferences])

  const fetchOpenCalls = useCallback(async () => {
    setLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 180))
    setOpenCalls(CURATED_OPEN_CALLS)
    setLastFetched(new Date().toISOString())
    setLoading(false)
  }, [])

  useEffect(() => {
    if (sessionToken && openCalls.length === 0) {
      fetchOpenCalls()
    }
  }, [sessionToken, openCalls.length, fetchOpenCalls])

  const toggleBookmark = async (callId) => {
    if (!sessionToken) return
    const existing = savedStates.find((s) => s.callId === callId)
    await saveCallStateMutation({
      sessionToken,
      callId,
      bookmarked: existing ? !existing.bookmarked : true,
    })
  }

  const markApplied = async (callId, status = 'preparing') => {
    if (!sessionToken) return
    await saveCallStateMutation({
      sessionToken,
      callId,
      applied: true,
      applicationStatus: status,
      submissionDate: new Date().toISOString().split('T')[0],
    })
  }

  const updateApplicationStatus = async (callId, status) => {
    if (!sessionToken) return
    await saveCallStateMutation({
      sessionToken,
      callId,
      applied: true,
      applicationStatus: status,
      ...(status === 'submitted' ? { submissionDate: new Date().toISOString().split('T')[0] } : {}),
    })
  }

  const updateChecklist = async (callId, checklist) => {
    if (!sessionToken) return
    await saveCallStateMutation({
      sessionToken,
      callId,
      checklist: checklist.map((item) => ({
        id: String(item.id),
        label: String(item.label),
        checked: Boolean(item.checked),
      })),
    })
  }

  const toggleHidden = async (callId) => {
    if (!sessionToken) return
    const existing = savedStates.find((s) => s.callId === callId)
    await saveCallStateMutation({
      sessionToken,
      callId,
      hidden: existing ? !existing.hidden : true,
    })
  }

  const updateCallNotes = async (callId, notes) => {
    if (!sessionToken) return
    await saveCallStateMutation({
      sessionToken,
      callId,
      notes,
    })
  }

  const updatePreferences = async (newPrefs) => {
    if (!sessionToken) return
    await updatePreferencesMutation({
      sessionToken,
      ...(newPrefs.mediums !== undefined && { mediums: newPrefs.mediums }),
      ...(newPrefs.location !== undefined && { location: newPrefs.location }),
      ...(newPrefs.careerStage !== undefined && { careerStage: newPrefs.careerStage }),
      ...(newPrefs.themes !== undefined && { themes: newPrefs.themes }),
      ...(newPrefs.maxEntryFee !== undefined && { maxEntryFee: newPrefs.maxEntryFee }),
      ...(newPrefs.preferNoFee !== undefined && { preferNoFee: newPrefs.preferNoFee }),
    })
  }

  const addCustomCall = async (callData) => {
    if (!sessionToken) return null
    return await createCustomCallMutation({
      sessionToken,
      title: callData.title.trim(),
      organization: callData.organization.trim(),
      type: callData.type || 'exhibition',
      location: callData.location?.trim() || undefined,
      deadline: callData.deadline || undefined,
      entryFee: callData.entryFee != null && callData.entryFee !== '' ? Number(callData.entryFee) : undefined,
      mediums: callData.mediums?.length ? callData.mediums : undefined,
      theme: callData.theme?.trim() || undefined,
      eligibility: callData.eligibility?.trim() || undefined,
      prizes: callData.prizes?.trim() || undefined,
      url: callData.url?.trim() || undefined,
      description: callData.description?.trim() || undefined,
    })
  }

  const updateCustomCall = async (id, updates) => {
    if (!sessionToken) return
    await updateCustomCallMutation({
      sessionToken,
      id,
      ...(updates.title !== undefined && { title: updates.title.trim() }),
      ...(updates.organization !== undefined && { organization: updates.organization.trim() }),
      ...(updates.type !== undefined && { type: updates.type }),
      ...(updates.location !== undefined && { location: updates.location.trim() }),
      ...(updates.deadline !== undefined && { deadline: updates.deadline || undefined }),
      ...(updates.entryFee !== undefined && {
        entryFee: updates.entryFee != null && updates.entryFee !== '' ? Number(updates.entryFee) : undefined,
      }),
      ...(updates.mediums !== undefined && { mediums: updates.mediums }),
      ...(updates.theme !== undefined && { theme: updates.theme.trim() }),
      ...(updates.eligibility !== undefined && { eligibility: updates.eligibility.trim() }),
      ...(updates.prizes !== undefined && { prizes: updates.prizes.trim() }),
      ...(updates.url !== undefined && { url: updates.url.trim() }),
      ...(updates.description !== undefined && { description: updates.description.trim() }),
    })
  }

  const deleteCustomCall = async (id) => {
    if (!sessionToken) return
    await deleteCustomCallMutation({ sessionToken, id })
  }

  const downloadICS = (call) => {
    const ics = generateICSFile(call)
    if (!ics) return
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${call.title.replace(/[^a-z0-9]/gi, '_')}_deadline.ics`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return {
    calls: enrichedCalls,
    preferences,
    loading,
    lastFetched,
    APPLICATION_STATUSES,
    fetchOpenCalls,
    toggleBookmark,
    markApplied,
    updateApplicationStatus,
    updateChecklist,
    toggleHidden,
    updateCallNotes,
    updatePreferences,
    addCustomCall,
    updateCustomCall,
    deleteCustomCall,
    getGoogleCalendarUrl,
    downloadICS,
  }
}
