import { describe, it, expect } from 'vitest'
import {
  parseLocalDate,
  daysUntil,
  isOverdue,
  getNextRecurringDate,
  getContactStatus,
  formatDeadlineInfo,
} from '../dateUtils'

describe('dateUtils', () => {
  it('parses YYYY-MM-DD as local calendar midnight without UTC shift', () => {
    const d = parseLocalDate('2027-03-15')
    expect(d.getFullYear()).toBe(2027)
    expect(d.getMonth()).toBe(2)
    expect(d.getDate()).toBe(15)
  })

  it('computes daysUntil and isOverdue accurately relative to reference date', () => {
    const ref = new Date(2026, 11, 23)
    expect(daysUntil('2026-12-23', ref)).toBe(0)
    expect(isOverdue('2026-12-23', ref)).toBe(false)
    expect(daysUntil('2026-12-22', ref)).toBe(-1)
    expect(isOverdue('2026-12-22', ref)).toBe(true)
    expect(daysUntil('2026-12-30', ref)).toBe(7)
    expect(isOverdue('2026-12-30', ref)).toBe(false)
  })

  it('formats deadline urgency labels clearly', () => {
    const ref = new Date(2026, 11, 23)
    expect(formatDeadlineInfo('2026-12-23', ref).label).toBe('Due today')
    expect(formatDeadlineInfo('2026-12-24', ref).label).toBe('Due tomorrow')
    expect(formatDeadlineInfo('2026-12-20', ref).urgency).toBe('urgent')
    expect(formatDeadlineInfo('2026-12-28', ref).urgency).toBe('soon')
  })

  it('computes next recurring dates for monthly, quarterly, and yearly', () => {
    const base = '2026-01-15'
    const monthly = getNextRecurringDate(base, 'monthly')
    expect(monthly.getFullYear()).toBe(2026)
    expect(monthly.getMonth()).toBe(1)

    const quarterly = getNextRecurringDate(base, 'quarterly')
    expect(quarterly.getMonth()).toBe(3)

    const yearly = getNextRecurringDate(base, 'yearly')
    expect(yearly.getFullYear()).toBe(2027)
    expect(yearly.getMonth()).toBe(0)
  })

  it('classifies collector contact status correctly', () => {
    const ref = new Date(2026, 11, 23)
    expect(getContactStatus(null, 90, ref)).toMatchObject({ status: 'never', urgent: true })
    expect(getContactStatus(new Date(2026, 11, 20).getTime(), 90, ref)).toMatchObject({
      status: 'recent',
      urgent: false,
    })
    expect(getContactStatus(new Date(2026, 7, 1).getTime(), 90, ref)).toMatchObject({
      status: 'overdue',
      urgent: true,
    })
  })
})
