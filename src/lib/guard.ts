import { NextResponse } from 'next/server'
import { all, run } from './db'
import { newId, nowIso } from './crypto'
import { canAccessRecord, shouldHide, type ActorLike, type Role } from './permissions'
import { getSessionUser, type SessionUser } from './session'

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Throwing helpers keep route handlers readable. */
export function badRequest(message: string): never {
  throw new HttpError(400, message)
}
export function unauthorized(message = 'Not signed in'): never {
  throw new HttpError(401, message)
}
export function forbidden(message = 'You do not have access to this record'): never {
  throw new HttpError(403, message)
}
export function notFound(message = 'Not found'): never {
  throw new HttpError(404, message)
}

/** Require a signed-in user; throws 401 otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) unauthorized()
  return user
}

/** Require one of the given roles; throws 403 otherwise. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser()
  if (!roles.includes(user.role)) forbidden('Your role does not permit this action')
  return user
}

/** Direct report ids for a manager (empty for other roles). */
export function teamMemberIds(managerId: string): string[] {
  return all<{ id: string }>('SELECT id FROM User WHERE managerId = ?', [managerId]).map((r) => r.id)
}

/** Owner ids the actor is allowed to see; null means unrestricted. */
export function visibleOwnerIds(user: SessionUser | ActorLike): string[] | null {
  if (user.role === 'ADMIN') return null
  if (user.role === 'MANAGER') return [user.id, ...teamMemberIds(user.id)]
  return [user.id]
}

/**
 * Assert the actor may read/write a record owned by `ownerId`.
 * `ownerManagerId` is the owner's manager, so managers can reach their team.
 */
export function assertRecordAccess(
  user: SessionUser,
  ownerId: string,
  write: boolean
): void {
  let ownerManagerId: string | null = null
  if (user.role !== 'ADMIN' && ownerId !== user.id) {
    const row = all<{ managerId: string | null }>('SELECT managerId FROM User WHERE id = ?', [ownerId])[0]
    ownerManagerId = row?.managerId ?? null
  }
  const verdict = canAccessRecord(user, ownerId, { ownerManagerId, write })
  if (verdict === 'deny') {
    // Do not distinguish "not found" from "not yours" to avoid leaking ids.
    forbidden()
  }
}

export function isHidden(user: SessionUser | ActorLike, ownerId: string): boolean {
  if (user.role === 'ADMIN' || ownerId === user.id) return false
  const row = all<{ managerId: string | null }>('SELECT managerId FROM User WHERE id = ?', [ownerId])[0]
  return shouldHide(user, ownerId, row?.managerId ?? null)
}

// ---------------------------------------------------------------------------
// Audit logging
// ---------------------------------------------------------------------------

export function audit(
  user: { id: string } | null,
  action: string,
  entityType: string,
  entityId?: string | null,
  metadata?: Record<string, unknown>
): void {
  try {
    run(
      'INSERT INTO AuditLog (id, userId, action, entityType, entityId, metadata, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        newId(),
        user?.id ?? null,
        action,
        entityType,
        entityId ?? null,
        metadata ? JSON.stringify(metadata) : null,
        nowIso(),
      ]
    )
  } catch {
    // Audit failures must never break the request path.
  }
}

// ---------------------------------------------------------------------------
// Response helpers
// ---------------------------------------------------------------------------

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status })
}

/** Convert thrown errors (including HttpError) into a JSON response. */
export function handleError(err: unknown): NextResponse {
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status })
  }
  if (err && typeof err === 'object' && 'issues' in err) {
    const issues = (err as { issues: { path: (string | number)[]; message: string }[] }).issues
    return NextResponse.json(
      {
        error: 'Validation failed',
        fieldErrors: issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      },
      { status: 400 }
    )
  }
  // Never leak internals to the client; log server-side only.
  console.error('[api] unhandled error:', err)
  return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
}

/** Wrap a route handler so errors become clean JSON responses. */
export function route<T extends unknown[]>(
  fn: (...args: T) => Promise<NextResponse>
): (...args: T) => Promise<NextResponse> {
  return async (...args: T) => {
    try {
      return await fn(...args)
    } catch (err) {
      return handleError(err)
    }
  }
}
