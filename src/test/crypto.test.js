import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword, generateSessionToken, hashToken } from '../../convex/lib/crypto'

async function legacyHash(password) {
  const encoder = new TextEncoder()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const combined = new Uint8Array(salt.length + encoder.encode(password).length)
  combined.set(salt)
  combined.set(encoder.encode(password), salt.length)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', combined))
  const out = new Uint8Array(salt.length + digest.length)
  out.set(salt)
  out.set(digest, salt.length)
  return btoa(String.fromCharCode(...out))
}

describe('convex/lib/crypto', () => {
  it('hashes new passwords with PBKDF2-SHA256 and verifies correctly', async () => {
    const hash = await hashPassword('atelier-studio-2027')
    expect(hash.startsWith('pbkdf2:100000:')).toBe(true)
    expect(await verifyPassword('atelier-studio-2027', hash)).toBe(true)
    expect(await verifyPassword('wrong-password', hash)).toBe(false)
  })

  it('remains compatible with legacy salted SHA-256 hashes', async () => {
    const oldHash = await legacyHash('legacy-secret')
    expect(oldHash.startsWith('pbkdf2:')).toBe(false)
    expect(await verifyPassword('legacy-secret', oldHash)).toBe(true)
    expect(await verifyPassword('nope', oldHash)).toBe(false)
  })

  it('generates unique session tokens and hashes them deterministically', async () => {
    const t1 = generateSessionToken()
    const t2 = generateSessionToken()
    expect(t1).not.toBe(t2)
    expect(await hashToken(t1)).toBe(await hashToken(t1))
    expect(await hashToken(t1)).not.toBe(await hashToken(t2))
  })
})
