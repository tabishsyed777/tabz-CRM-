import { describe, expect, it } from 'vitest'
import { escapeHtml, isValidEmail, isValidPhone, sanitizeHtml, slugify, truncate } from '@/lib/security'
import { hashPassword, verifyPassword, createSessionToken, verifySessionToken } from '@/lib/crypto'

describe('escapeHtml', () => {
  it('escapes the five dangerous characters', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    )
  })
  it('escapes ampersands first so entities are not double-decoded', () => {
    expect(escapeHtml('a & b')).toBe('a &amp; b')
  })
  it('neutralises an attribute-breakout payload', () => {
    expect(escapeHtml('" onmouseover="alert(1)')).not.toContain('" onmouseover="')
  })
})

describe('sanitizeHtml', () => {
  it('removes script tags', () => {
    expect(sanitizeHtml('<script>alert(1)</script>hello')).toBe('hello')
  })
  it('removes inline event handlers', () => {
    expect(sanitizeHtml('<img src=x onerror=alert(1)>')).not.toContain('onerror')
  })
  it('neutralises javascript: urls', () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).not.toContain('javascript:')
  })
  it('strips iframes', () => {
    expect(sanitizeHtml('<iframe src="//evil"></iframe>ok')).toBe('ok')
  })
})

describe('isValidEmail / isValidPhone', () => {
  it.each([
    ['a@b.co', true],
    ['first.last+tag@sub.example.com', true],
    ['bad', false],
    ['a@b', false],
    ['a b@c.co', false],
    ['', false],
  ])('email %s -> %s', (input, expected) => {
    expect(isValidEmail(input)).toBe(expected)
  })

  it('accepts international formats and rejects short numbers', () => {
    expect(isValidPhone('+44 20 7946 0011')).toBe(true)
    expect(isValidPhone('123')).toBe(false)
    expect(isValidPhone('1234567890123456789')).toBe(false)
  })
})

describe('truncate / slugify', () => {
  it('leaves short strings alone and truncates long ones', () => {
    expect(truncate('abc', 10)).toBe('abc')
    expect(truncate('a'.repeat(50), 10)).toHaveLength(10)
  })
  it('slugifies', () => {
    expect(slugify('Northwind Traders Ltd!')).toBe('northwind-traders-ltd')
  })
})

describe('password hashing', () => {
  it('never stores the plaintext password', () => {
    const hash = hashPassword('password123')
    expect(hash).not.toContain('password123')
    expect(hash.startsWith('scrypt$')).toBe(true)
  })

  it('produces a different hash for the same password (unique salt)', () => {
    const a = hashPassword('password123')
    const b = hashPassword('password123')
    expect(a).not.toBe(b)
    expect(verifyPassword('password123', a)).toBe(true)
    expect(verifyPassword('password123', b)).toBe(true)
  })

  it('rejects the wrong password', () => {
    const hash = hashPassword('correct-horse')
    expect(verifyPassword('wrong-horse', hash)).toBe(false)
  })

  it('rejects a malformed stored hash instead of throwing', () => {
    expect(verifyPassword('x', 'not-a-hash')).toBe(false)
    expect(verifyPassword('x', '')).toBe(false)
  })
})

describe('session tokens', () => {
  process.env.NEXTAUTH_SECRET = 'test-secret'

  it('round-trips a valid token', () => {
    const token = createSessionToken({ id: 'u1', email: 'a@b.co', role: 'ADMIN' })
    const payload = verifySessionToken(token)
    expect(payload?.userId).toBe('u1')
    expect(payload?.role).toBe('ADMIN')
  })

  it('rejects a tampered payload', () => {
    const token = createSessionToken({ id: 'u1', email: 'a@b.co', role: 'SALES_REP' })
    const [body, sig] = token.split('.')
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString())
    decoded.role = 'ADMIN' // privilege escalation attempt
    const forged = `${Buffer.from(JSON.stringify(decoded)).toString('base64url')}.${sig}`
    expect(verifySessionToken(forged)).toBeNull()
  })

  it('rejects a tampered signature', () => {
    const token = createSessionToken({ id: 'u1', email: 'a@b.co', role: 'ADMIN' })
    const [body] = token.split('.')
    expect(verifySessionToken(`${body}.${'0'.repeat(64)}`)).toBeNull()
  })

  it('rejects expired tokens', () => {
    const token = createSessionToken({ id: 'u1', email: 'a@b.co', role: 'ADMIN' }, -1000)
    expect(verifySessionToken(token)).toBeNull()
  })

  it('rejects missing or malformed tokens', () => {
    expect(verifySessionToken(undefined)).toBeNull()
    expect(verifySessionToken('')).toBeNull()
    expect(verifySessionToken('garbage')).toBeNull()
  })
})
