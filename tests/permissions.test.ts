import { describe, expect, it } from 'vitest'
import { canAccessRecord, hasPermission, ownerScope, shouldHide } from '@/lib/permissions'

describe('hasPermission', () => {
  it('gives admins full access', () => {
    expect(hasPermission('ADMIN', 'record:read_all')).toBe(true)
    expect(hasPermission('ADMIN', 'user:manage')).toBe(true)
    expect(hasPermission('ADMIN', 'record:delete')).toBe(true)
  })

  it('gives managers team access but not settings or user management', () => {
    expect(hasPermission('MANAGER', 'record:read_team')).toBe(true)
    expect(hasPermission('MANAGER', 'import')).toBe(true)
    expect(hasPermission('MANAGER', 'settings')).toBe(false)
    expect(hasPermission('MANAGER', 'user:manage')).toBe(false)
    expect(hasPermission('MANAGER', 'record:read_all')).toBe(false)
  })

  it('does not let sales reps delete or import', () => {
    expect(hasPermission('SALES_REP', 'record:delete')).toBe(false)
    expect(hasPermission('SALES_REP', 'import')).toBe(false)
    expect(hasPermission('SALES_REP', 'record:create')).toBe(true)
  })
})

describe('canAccessRecord', () => {
  const admin = { id: 'u-admin', role: 'ADMIN' as const }
  const manager = { id: 'u-manager', role: 'MANAGER' as const }
  const rep = { id: 'u-rep1', role: 'SALES_REP' as const }

  it('lets an admin read and write any record', () => {
    expect(canAccessRecord(admin, 'someone-else')).toBe('read')
    expect(canAccessRecord(admin, 'someone-else', { write: true })).toBe('write')
  })

  it('lets a rep read and write only their own records', () => {
    expect(canAccessRecord(rep, 'u-rep1')).toBe('read')
    expect(canAccessRecord(rep, 'u-rep1', { write: true })).toBe('write')
  })

  it('denies a rep access to another rep record (IDOR guard)', () => {
    expect(canAccessRecord(rep, 'u-rep2')).toBe('deny')
    expect(canAccessRecord(rep, 'u-rep2', { write: true })).toBe('deny')
    expect(shouldHide(rep, 'u-rep2', 'u-manager')).toBe(true)
  })

  it('lets a manager access their direct reports record', () => {
    expect(canAccessRecord(manager, 'u-rep1', { ownerManagerId: 'u-manager', write: true })).toBe('write')
  })

  it('denies a manager access to a rep who is not their report', () => {
    expect(canAccessRecord(manager, 'u-rep9', { ownerManagerId: 'u-other-manager' })).toBe('deny')
  })
})

describe('ownerScope', () => {
  it('returns null (unrestricted) for admins', () => {
    expect(ownerScope({ id: 'a', role: 'ADMIN' }, ['x'])).toBeNull()
  })
  it('includes the manager and their team for managers', () => {
    expect(ownerScope({ id: 'm', role: 'MANAGER' }, ['r1', 'r2'])).toEqual(['m', 'r1', 'r2'])
  })
  it('returns only the user for reps', () => {
    expect(ownerScope({ id: 'r1', role: 'SALES_REP' }, ['m'])).toEqual(['r1'])
  })
})
