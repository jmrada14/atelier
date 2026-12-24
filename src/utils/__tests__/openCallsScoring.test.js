import { describe, it, expect } from 'vitest'
import {
  calculateRecommendationScore,
  getGoogleCalendarUrl,
  generateICSFile,
} from '../openCallsScoring'

describe('openCallsScoring', () => {
  it('boosts matching medium, location, free fee, and featured calls', () => {
    const call = {
      title: 'Painting Fellowship',
      location: 'Chicago, IL',
      mediums: ['Painting'],
      eligibility: 'Emerging artists',
      theme: 'Abstract landscape',
      entryFee: 0,
      featured: true,
    }
    const prefs = {
      mediums: ['Painting'],
      location: 'Chicago, IL',
      careerStage: 'emerging',
      themes: ['abstract'],
      preferNoFee: true,
      maxEntryFee: 25,
    }
    const res = calculateRecommendationScore(call, prefs)
    expect(res.score).toBeGreaterThanOrEqual(85)
    expect(res.recommendation).toBe('highly-recommended')
  })

  it('penalizes entry fee above artist budget', () => {
    const basePrefs = { maxEntryFee: 20 }
    const cheap = calculateRecommendationScore({ entryFee: 10 }, basePrefs)
    const expensive = calculateRecommendationScore({ entryFee: 60 }, basePrefs)
    expect(cheap.score).toBeGreaterThan(expensive.score)
  })

  it('generates valid Google Calendar and ICS outputs and handles rolling deadlines', () => {
    expect(getGoogleCalendarUrl({ title: 'Rolling', deadline: null })).toBeNull()
    expect(generateICSFile({ title: 'Rolling', deadline: null })).toBeNull()

    const call = {
      title: 'Spring Grant',
      organization: 'Art Foundation',
      location: 'New York, NY',
      deadline: '2027-04-15',
      url: 'https://example.org',
      type: 'grant',
    }
    expect(getGoogleCalendarUrl(call)).toContain('20270415')
    const ics = generateICSFile(call)
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270415')
    expect(ics).toContain('SUMMARY:Deadline: Spring Grant')
  })
})
