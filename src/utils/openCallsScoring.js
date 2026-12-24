import { daysUntil, parseLocalDate } from './dateUtils'

export function calculateRecommendationScore(call, preferences = {}) {
  let score = 50
  const reasons = []

  // Medium match
  if (preferences.mediums?.length > 0 && call.mediums?.length > 0) {
    const isAllMediums = call.mediums.some((m) => m.toLowerCase().includes('all medium'))
    const matchingMediums = call.mediums.filter((m) =>
      preferences.mediums.some(
        (pm) =>
          m.toLowerCase().includes(pm.toLowerCase()) ||
          pm.toLowerCase().includes(m.toLowerCase())
      )
    )
    if (matchingMediums.length > 0) {
      score += 20
      reasons.push(`Matches medium: ${matchingMediums.slice(0, 2).join(', ')}`)
    } else if (isAllMediums) {
      score += 10
      reasons.push('Open to all mediums')
    }
  }

  // Location match
  if (preferences.location && call.location) {
    const prefLoc = preferences.location.toLowerCase()
    const callLoc = call.location.toLowerCase()
    const prefCity = prefLoc.split(',')[0].trim()
    const callCity = callLoc.split(',')[0].trim()
    if (
      callLoc.includes('international') ||
      callLoc.includes('national') ||
      callLoc.includes('online')
    ) {
      score += 5
      reasons.push('Open location')
    } else if (
      callLoc.includes(prefLoc) ||
      (prefCity && callLoc.includes(prefCity)) ||
      (callCity && prefLoc.includes(callCity))
    ) {
      score += 15
      reasons.push('Local opportunity')
    }
  }

  // Career stage match
  if (preferences.careerStage && call.eligibility) {
    const eligLower = call.eligibility.toLowerCase()
    if (
      eligLower.includes(preferences.careerStage.toLowerCase()) ||
      eligLower.includes('all')
    ) {
      score += 10
      reasons.push('Fits career stage')
    }
  }

  // Theme match
  if (preferences.themes?.length > 0 && call.theme) {
    const themeLower = call.theme.toLowerCase()
    const matchingThemes = preferences.themes.filter((t) =>
      t && themeLower.includes(t.toLowerCase())
    )
    if (matchingThemes.length > 0) {
      score += 15
      reasons.push(`Theme: ${matchingThemes.slice(0, 2).join(', ')}`)
    }
  }

  // Fee considerations
  if (call.entryFee === 0) {
    if (preferences.preferNoFee) {
      score += 10
      reasons.push('No entry fee')
    } else {
      score += 5
      reasons.push('Free to apply')
    }
  } else if (
    preferences.maxEntryFee != null &&
    call.entryFee != null &&
    call.entryFee <= preferences.maxEntryFee
  ) {
    score += 5
    reasons.push('Within fee budget')
  } else if (
    preferences.maxEntryFee != null &&
    call.entryFee != null &&
    call.entryFee > preferences.maxEntryFee
  ) {
    score -= 15
    reasons.push('Above fee budget')
  }

  // Deadline urgency bonus
  if (call.deadline) {
    const days = daysUntil(call.deadline)
    if (days !== null && days >= 0 && days <= 14) {
      score += 5
      reasons.push('Closing soon')
    }
  }

  // Featured bonus
  if (call.featured) {
    score += 5
    reasons.push('Featured opportunity')
  }

  const finalScore = Math.min(100, Math.max(0, score))
  return {
    score: finalScore,
    reasons,
    recommendation:
      finalScore >= 75
        ? 'highly-recommended'
        : finalScore >= 55
        ? 'recommended'
        : 'consider',
  }
}

export function getGoogleCalendarUrl(call) {
  if (!call?.deadline) return null
  const date = parseLocalDate(call.deadline)
  if (!date) return null
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const dateStr = `${y}${m}${d}`

  const title = encodeURIComponent(`Deadline: ${call.title}`)
  const details = encodeURIComponent(
    `Open Call: ${call.title}\nOrganization: ${call.organization}\nType: ${call.type || 'opportunity'}\n\nURL: ${call.url || 'N/A'}`
  )
  const location = encodeURIComponent(call.location || '')

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dateStr}/${dateStr}&details=${details}&location=${location}`
}

export function generateICSFile(call) {
  if (!call?.deadline) return null
  const date = parseLocalDate(call.deadline)
  if (!date) return null
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const dateStr = `${y}${m}${d}`

  const escapeICS = (str = '') =>
    String(str).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Atelier//Open Calls//EN',
    'BEGIN:VEVENT',
    `DTSTART;VALUE=DATE:${dateStr}`,
    `DTEND;VALUE=DATE:${dateStr}`,
    `SUMMARY:${escapeICS(`Deadline: ${call.title}`)}`,
    `DESCRIPTION:${escapeICS(`Open Call: ${call.title}\nOrganization: ${call.organization}\nType: ${call.type || 'opportunity'}\nURL: ${call.url || 'N/A'}`)}`,
    `LOCATION:${escapeICS(call.location || '')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}
