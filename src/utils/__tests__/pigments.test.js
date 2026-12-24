import { describe, it, expect } from 'vitest'
import { resolvePigmentColor } from '../pigments'

describe('pigments', () => {
  it('resolves exact pigment names case-insensitively', () => {
    expect(resolvePigmentColor('Ultramarine Blue')).toBe('#29489B')
    expect(resolvePigmentColor('viridian')).toBe('#1E755C')
    expect(resolvePigmentColor('Burnt Sienna')).toBe('#A04A2A')
  })

  it('resolves direct hex codes', () => {
    expect(resolvePigmentColor('#abc')).toBe('#abc')
    expect(resolvePigmentColor('#1E3A5F')).toBe('#1E3A5F')
  })

  it('resolves fuzzy compound descriptions', () => {
    expect(resolvePigmentColor('Gamblin Cadmium Red Medium 37ml')).toBe('#C92420')
  })

  it('returns null for unknown values', () => {
    expect(resolvePigmentColor('Mystery tube')).toBeNull()
    expect(resolvePigmentColor('')).toBeNull()
    expect(resolvePigmentColor(null)).toBeNull()
  })
})
