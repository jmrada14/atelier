/**
 * Crypto utilities for password hashing and session tokens
 * Uses SubtleCrypto which is available in Convex runtime.
 *
 * New passwords use PBKDF2-SHA256 (100,000 iterations) with a random 16-byte salt.
 * Legacy salted SHA-256 hashes remain verifiable so existing accounts keep working.
 */

const PBKDF2_PREFIX = "pbkdf2";
const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;
const DERIVED_KEY_BYTES = 32;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derivePbkdf2(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: salt as BufferSource,
      iterations,
    },
    keyMaterial,
    DERIVED_KEY_BYTES * 8
  );
  return new Uint8Array(bits);
}

// Hash a password with PBKDF2-SHA256 and a random salt
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}:${PBKDF2_ITERATIONS}:${toBase64(salt)}:${toBase64(derived)}`;
}

// Verify a password against a stored PBKDF2 or legacy salted SHA-256 hash
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  try {
    if (storedHash.startsWith(`${PBKDF2_PREFIX}:`)) {
      const parts = storedHash.split(":");
      if (parts.length !== 4) return false;
      const iterations = parseInt(parts[1], 10);
      if (!Number.isFinite(iterations) || iterations < 1) return false;
      const salt = fromBase64(parts[2]);
      const expectedHash = fromBase64(parts[3]);
      const derived = await derivePbkdf2(password, salt, iterations);
      return constantTimeEqual(derived, expectedHash);
    }

    // Legacy salted SHA-256 fallback
    const storedBytes = fromBase64(storedHash);
    if (storedBytes.length <= SALT_BYTES) return false;
    const salt = storedBytes.slice(0, SALT_BYTES);
    const storedHashPart = storedBytes.slice(SALT_BYTES);

    const encoder = new TextEncoder();
    const passwordData = encoder.encode(password);
    const combined = new Uint8Array(salt.length + passwordData.length);
    combined.set(salt);
    combined.set(passwordData, salt.length);

    const hashBuffer = await crypto.subtle.digest("SHA-256", combined);
    const hashArray = new Uint8Array(hashBuffer);
    return constantTimeEqual(hashArray, storedHashPart);
  } catch {
    return false;
  }
}

// Generate a cryptographically secure session token
export function generateSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toBase64(bytes);
}

// Hash a session token for storage (we don't store raw tokens)
export async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return toBase64(new Uint8Array(hashBuffer));
}
