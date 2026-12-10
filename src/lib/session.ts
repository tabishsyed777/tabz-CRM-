import { cookies } from 'next/headers'
import { get } from './db'
import { verifySessionToken, type SessionPayload } from './crypto'
import type { Role } from './permissions'

export const SESSION_COOKIE = 'crm_session'

export type SessionUser = {
  id: string
  email: string
  name: string
  role: Role
}

/** Read + validate the session cookie. Returns null when not signed in. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const raw = (await cookies()).get(SESSION_COOKIE)?.value
  const payload: SessionPayload | null = verifySessionToken(raw)
  if (!payload) return null
  const row = get<{ id: string; email: string; name: string; role: string; isActive: number }>(
    'SELECT id, email, name, role, isActive FROM User WHERE id = ?',
    [payload.userId]
  )
  if (!row || !row.isActive) return null
  return { id: row.id, email: row.email, name: row.name, role: row.role as Role }
}

export function setSessionCookie(token: string, remember: boolean) {
  const maxAge = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24
  ;(cookies() as unknown as {
    set: (n: string, v: string, o: Record<string, unknown>) => void
  }).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  })
}

export function clearSessionCookie() {
  ;(cookies() as unknown as { delete: (n: string) => void }).delete(SESSION_COOKIE)
}
