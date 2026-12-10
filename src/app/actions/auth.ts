'use server'

import { redirect } from 'next/navigation'
import { get } from '@/lib/db'
import { createSessionToken, verifyPassword } from '@/lib/crypto'
import { audit } from '@/lib/guard'
import { loginSchema } from '@/lib/validation'
import { clearSessionCookie, setSessionCookie } from '@/lib/session'

export type LoginState = { error?: string }

/**
 * Simple in-memory rate limiter for the login form.
 * Resets on server restart; good enough to blunt casual brute force, and it is
 * documented as an assumption in REBUILD_REPORT.md (a shared store is needed
 * for multi-instance deployments).
 */
const attempts = new Map<string, { count: number; first: number }>()
const WINDOW_MS = 5 * 60 * 1000
const MAX_ATTEMPTS = 8

function rateLimited(key: string): boolean {
  const now = Date.now()
  const rec = attempts.get(key)
  if (!rec || now - rec.first > WINDOW_MS) {
    attempts.set(key, { count: 1, first: now })
    return false
  }
  rec.count += 1
  return rec.count > MAX_ATTEMPTS
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const remember = formData.get('remember') === 'on'

  const parsed = loginSchema.safeParse({ email, password })
  if (!parsed.success) {
    return { error: 'Enter a valid email address and password.' }
  }

  if (rateLimited(email)) {
    return { error: 'Too many attempts. Please wait a few minutes and try again.' }
  }

  const user = get<{ id: string; email: string; passwordHash: string; role: string; isActive: number }>(
    'SELECT id, email, passwordHash, role, isActive FROM User WHERE lower(email) = ?',
    [email]
  )

  // Always run a hash comparison to keep timing roughly constant.
  const ok = user ? verifyPassword(password, user.passwordHash) : verifyPassword(password, 'scrypt$16384$8$1$00$00')

  if (!user || !ok || !user.isActive) {
    audit(user ? { id: user.id } : null, 'LOGIN_FAILED', 'User', user?.id ?? null, { email })
    return { error: 'Incorrect email or password.' }
  }

  attempts.delete(email)
  setSessionCookie(createSessionToken(user, remember ? 1000 * 60 * 60 * 24 * 30 : undefined), remember)
  audit({ id: user.id }, 'LOGIN', 'User', user.id)
  redirect('/dashboard')
}

export async function logoutAction(): Promise<void> {
  clearSessionCookie()
  redirect('/login')
}
