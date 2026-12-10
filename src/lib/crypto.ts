import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

/**
 * Password hashing using scrypt (built into Node, no native deps).
 * Format: scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>
 * bcrypt (the blueprint's choice) needs a native module that will not build in
 * this environment, so scrypt is used instead; it is a memory-hard KDF and is
 * an acceptable choice for password storage.
 */
const N = 16384
const r = 8
const p = 1
const KEYLEN = 64

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, KEYLEN, { N, r, p })
  return `scrypt$${N}$${r}$${p}$${salt.toString('hex')}$${hash.toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const parts = stored.split('$')
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false
    const [, nStr, rStr, pStr, saltHex, hashHex] = parts
    const salt = Buffer.from(saltHex, 'hex')
    const expected = Buffer.from(hashHex, 'hex')
    const actual = scryptSync(password, salt, expected.length, {
      N: Number(nStr),
      r: Number(rStr),
      p: Number(pStr),
    })
    return expected.length === actual.length && timingSafeEqual(expected, actual)
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Session tokens (signed, stateless)
// ---------------------------------------------------------------------------

function secret(): string {
  const s = process.env.NEXTAUTH_SECRET
  if (!s) throw new Error('NEXTAUTH_SECRET is not set')
  return s
}

function sign(payload: string): string {
  return createHash('sha256').update(`${payload}.${secret()}`).digest('hex')
}

export type SessionPayload = { userId: string; email: string; role: string; exp: number }

export function createSessionToken(user: { id: string; email: string; role: string }, ttlMs = 1000 * 60 * 60 * 24 * 7): string {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + ttlMs,
  }
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${body}.${sign(body)}`
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expected = sign(body)
  if (sig.length !== expected.length) return null
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload
    if (!payload.userId || !payload.exp || payload.exp < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

/** Stored on the session record; allows revoking tokens across password changes. */
export function userSessionVersion(passwordHash: string): string {
  return createHash('sha256').update(passwordHash).digest('hex').slice(0, 16)
}

export function newId(): string {
  // cuid-like, URL-safe, collision-resistant enough for this app.
  return `c${Date.now().toString(36)}${randomBytes(8).toString('hex')}`
}

export function nowIso(): string {
  return new Date().toISOString()
}
