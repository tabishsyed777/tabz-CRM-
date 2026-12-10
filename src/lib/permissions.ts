/**
 * Role-based access control helpers.
 * Server-side enforcement lives in src/lib/guard.ts; these are the pure rules
 * so they can be unit tested without a database or HTTP request.
 */

export type Role = 'ADMIN' | 'MANAGER' | 'SALES_REP'

/** Minimal shape needed for permission checks (a full user also satisfies it). */
export type ActorLike = { id: string; role: Role }

export type Permission =
  | 'record:read_all'
  | 'record:read_team'
  | 'record:create'
  | 'record:update_all'
  | 'record:update_team'
  | 'record:delete'
  | 'record:restore'
  | 'import'
  | 'export'
  | 'reports:team'
  | 'settings'
  | 'user:manage'

const MATRIX: Record<Role, Permission[]> = {
  ADMIN: [
    'record:read_all',
    'record:create',
    'record:update_all',
    'record:delete',
    'record:restore',
    'import',
    'export',
    'reports:team',
    'settings',
    'user:manage',
  ],
  MANAGER: [
    'record:read_team',
    'record:create',
    'record:update_team',
    'import',
    'export',
    'reports:team',
  ],
  SALES_REP: ['record:create', 'export'],
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return MATRIX[role]?.includes(permission) ?? false
}

export type Verdict = 'allow' | 'read' | 'write' | 'deny'

/**
 * Decide what a user may do with a record they do not necessarily own.
 *
 * - ADMIN: full read/write on everything.
 * - MANAGER: read/write records owned by themselves or their direct reports.
 * - SALES_REP: read/write only their own records.
 */
export function canAccessRecord(
  actor: { id: string; role: Role },
  ownerId: string,
  options: { ownerManagerId?: string | null; write?: boolean } = {}
): Verdict {
  if (actor.role === 'ADMIN') return options.write ? 'write' : 'read'
  const isOwner = actor.id === ownerId
  if (isOwner) return options.write ? 'write' : 'read'
  if (actor.role === 'MANAGER' && options.ownerManagerId === actor.id) {
    return options.write ? 'write' : 'read'
  }
  return 'deny'
}

/** True when a record should be hidden from the actor entirely. */
export function shouldHide(
  actor: { id: string; role: Role },
  ownerId: string,
  ownerManagerId?: string | null
): boolean {
  return canAccessRecord(actor, ownerId, { ownerManagerId }) === 'deny'
}

/**
 * SQL fragment limiting which ownerIds the actor may see.
 * Returns null for unrestricted access (ADMIN).
 */
export function ownerScope(
  actor: { id: string; role: Role },
  teamMemberIds: string[]
): string[] | null {
  if (actor.role === 'ADMIN') return null
  if (actor.role === 'MANAGER') return [actor.id, ...teamMemberIds]
  return [actor.id]
}
