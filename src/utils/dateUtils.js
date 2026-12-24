/**
 * Timezone-safe calendar date utilities for Atelier.
 * Parsing YYYY-MM-DD strings as local calendar midnight prevents
 * off-by-one day shifts across timezones.
 */

export function parseLocalDate(value) {
  if (!value) return null
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : new Date(value.getTime())
  }
  if (typeof value === 'number') {
    const d = new Date(value)
    return isNaN(d.getTime()) ? null : d
  }
  if (typeof value === 'string') {
    const dateOnly = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (dateOnly) {
      const year = Number(dateOnly[1])
      const month = Number(dateOnly[2]) - 1
      const day = Number(dateOnly[3])
      return new Date(year, month, day)
    }
    const parsed = new Date(value)
    return isNaN(parsed.getTime()) ? null : parsed
  }
  return null
}

function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function toDateInputValue(value = new Date()) {
  const date = parseLocalDate(value)
  if (!date) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDate(dateValue, options = {}) {
  if (!dateValue) return 'Never'
  const date = parseLocalDate(dateValue)
  if (!date) return 'Invalid date'
  const currentYear = new Date().getFullYear()
  return date.toLocaleDateString('en-US', {
    year: options.includeYear === false && date.getFullYear() === currentYear ? undefined : 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  })
}

export function daysSince(dateValue, referenceDate = new Date()) {
  if (!dateValue) return null
  const date = parseLocalDate(dateValue)
  if (!date) return null
  const ref = startOfDay(parseLocalDate(referenceDate) || new Date())
  const target = startOfDay(date)
  return Math.floor((ref.getTime() - target.getTime()) / (1000 * 60 * 60 * 24))
}

export function daysUntil(dateValue, referenceDate = new Date()) {
  if (!dateValue) return null
  const date = parseLocalDate(dateValue)
  if (!date) return null
  const ref = startOfDay(parseLocalDate(referenceDate) || new Date())
  const target = startOfDay(date)
  return Math.round((target.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24))
}

export function isOverdue(dateValue, referenceDate = new Date()) {
  const diff = daysUntil(dateValue, referenceDate)
  if (diff === null) return false
  return diff < 0
}

export function getNextRecurringDate(fromDate = new Date(), frequency = 'quarterly') {
  const base = parseLocalDate(fromDate) || startOfToday()
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  if (frequency === 'monthly') {
    next.setMonth(next.getMonth() + 1)
  } else if (frequency === 'yearly') {
    next.setFullYear(next.getFullYear() + 1)
  } else {
    next.setMonth(next.getMonth() + 3)
  }
  return next
}

export function getNextQuarterlyDate(fromDate = new Date()) {
  return getNextRecurringDate(fromDate, 'quarterly')
}

export function formatDeadlineInfo(dateValue, referenceDate = new Date()) {
  if (!dateValue) return null
  const diffDays = daysUntil(dateValue, referenceDate)
  if (diffDays === null) return null

  const formatted = formatDate(dateValue, { includeYear: false })

  let urgency = ''
  if (diffDays < 0) urgency = 'urgent'
  else if (diffDays <= 7) urgency = 'soon'

  let label = formatted
  if (diffDays === 0) label = 'Due today'
  else if (diffDays === 1) label = 'Due tomorrow'
  else if (diffDays === -1) label = '1 day overdue'
  else if (diffDays < -1) label = `${Math.abs(diffDays)} days overdue`
  else if (diffDays <= 14) label = `${diffDays} days left`

  return { formatted, label, urgency, diffDays, isClosed: diffDays < 0 }
}

export function getContactStatus(lastContactedAt, thresholdDays = 90, referenceDate = new Date()) {
  if (!lastContactedAt) {
    return { status: 'never', label: 'Never contacted', urgent: true }
  }

  const days = daysSince(lastContactedAt, referenceDate)
  if (days === null) {
    return { status: 'never', label: 'Never contacted', urgent: true }
  }

  const label = days === 0 ? 'Today' : days === 1 ? '1 day ago' : `${days} days ago`

  if (days > thresholdDays) {
    return { status: 'overdue', label, urgent: true }
  }

  if (days > thresholdDays - 14) {
    return { status: 'soon', label, urgent: false }
  }

  return { status: 'recent', label, urgent: false }
}
