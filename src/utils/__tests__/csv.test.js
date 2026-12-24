import { describe, it, expect } from 'vitest'
import { parseCSV, generateCSV } from '../csv'

describe('csv utilities', () => {
  it('handles quoted commas, escaped quotes, and multiline notes in round-trip', () => {
    const headers = ['Name', 'Email', 'Notes']
    const rows = [
      ['Elena Vance', 'elena@example.com', 'Interested in "Harbor, Study II"\nFollow up in spring'],
      ['Gallery North', 'info@north.art', 'Chelsea, NY'],
    ]
    const csv = generateCSV(headers, rows)
    const parsed = parseCSV(csv)
    expect(parsed).toEqual([headers, ...rows])
  })

  it('strips UTF-8 BOM and skips blank trailing lines', () => {
    const raw = '\uFEFFName,Email\r\nAda,ada@example.com\r\n\r\n'
    expect(parseCSV(raw)).toEqual([
      ['Name', 'Email'],
      ['Ada', 'ada@example.com'],
    ])
  })
})
