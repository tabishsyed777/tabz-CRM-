/**
 * Read-only query helpers.
 *
 * These live outside src/app/actions/* because Next.js requires that a
 * "use server" module exports only async functions.
 */
import { all, get } from './db'
import { visibleOwnerIds } from './guard'
import type { ActorLike } from './permissions'

export type ContactListRow = {
  id: string
  firstName: string
  lastName: string | null
  email: string | null
  phone: string | null
  jobTitle: string | null
  isPrimary: number
  ownerId: string
  companyId: string | null
  leadId: string | null
  notes: string | null
  createdAt: string
  deletedAt: string | null
  ownerName?: string
  companyName?: string | null
}

export type TaskListRow = {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  dueDate: string | null
  assigneeId: string
  creatorId: string
  leadId: string | null
  contactId: string | null
  dealId: string | null
  completedAt: string | null
  createdAt: string
  assigneeName?: string
  leadName?: string | null
}

export type DealListRow = {
  id: string
  title: string
  value: number
  currency: string
  probability: number
  stage: string
  lostReason: string | null
  expectedCloseDate: string | null
  actualCloseDate: string | null
  ownerId: string
  companyId: string | null
  deletedAt: string | null
  createdAt: string
  ownerName?: string
  companyName?: string | null
}

export type ActivityListRow = {
  id: string
  type: string
  title: string
  body: string | null
  createdAt: string
  userName: string | null
}

export type UserListRow = {
  id: string
  name: string
  email: string
  role: string
  isActive: number
  managerName: string | null
}

export function listContacts(params: {
  page?: number
  pageSize?: number
  search?: string
  ownerIds?: string[] | null
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}) {
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? 20
  const where: string[] = ['c.deletedAt IS NULL']
  const args: (string | number)[] = []
  if (params.ownerIds) {
    if (!params.ownerIds.length) where.push('1=0')
    else {
      where.push(`c.ownerId IN (${params.ownerIds.map(() => '?').join(',')})`)
      args.push(...params.ownerIds)
    }
  }
  if (params.search) {
    where.push('(c.firstName LIKE ? OR c.lastName LIKE ? OR c.email LIKE ?)')
    const like = `%${params.search}%`
    args.push(like, like, like)
  }
  const sortMap: Record<string, string> = {
    createdAt: 'c.createdAt',
    firstName: 'c.firstName',
    lastName: 'c.lastName',
    email: 'c.email',
  }
  const col = sortMap[params.sortBy ?? 'createdAt'] ?? 'c.createdAt'
  const dir = params.sortDir === 'asc' ? 'ASC' : 'DESC'
  const whereSql = `WHERE ${where.join(' AND ')}`
  const total = get<{ c: number }>(`SELECT COUNT(*) c FROM Contact c ${whereSql}`, args)?.c ?? 0
  const rows = all<ContactListRow>(
    `SELECT c.*, u.name ownerName, co.name companyName FROM Contact c
     LEFT JOIN User u ON u.id=c.ownerId LEFT JOIN Company co ON co.id=c.companyId
     ${whereSql} ORDER BY ${col} ${dir} LIMIT ? OFFSET ?`,
    [...args, pageSize, (page - 1) * pageSize]
  )
  return { rows, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) }
}

export function listTasks(
  actor: ActorLike,
  filter?: string
) {
  const owners = visibleOwnerIds(actor)
  const where: string[] = []
  const args: (string | number)[] = []
  if (owners) {
    if (!owners.length) where.push('1=0')
    else {
      where.push(`t.assigneeId IN (${owners.map(() => '?').join(',')})`)
      args.push(...owners)
    }
  }
  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()
  const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7).toISOString()

  if (filter === 'overdue') {
    where.push("t.status != 'DONE' AND t.dueDate IS NOT NULL AND t.dueDate < ?")
    args.push(now.toISOString())
  } else if (filter === 'today') {
    where.push('t.dueDate >= ? AND t.dueDate < ?')
    args.push(startOfDay, endOfDay)
  } else if (filter === 'week') {
    where.push('t.dueDate >= ? AND t.dueDate < ?')
    args.push(startOfDay, endOfWeek)
  } else if (filter === 'none') {
    where.push('t.dueDate IS NULL')
  } else if (filter === 'done') {
    where.push("t.status = 'DONE'")
  } else {
    where.push("t.status != 'DONE'")
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
  return all<TaskListRow>(
    `SELECT t.*, u.name assigneeName, l.firstName || ' ' || COALESCE(l.lastName,'') leadName
     FROM Task t LEFT JOIN User u ON u.id=t.assigneeId LEFT JOIN Lead l ON l.id=t.leadId
     ${whereSql} ORDER BY (t.dueDate IS NULL), t.dueDate ASC, t.createdAt DESC LIMIT 200`,
    args
  )
}

export function listDeals(ownerIds: string[] | null) {
  const where = ['d.deletedAt IS NULL']
  const args: string[] = []
  if (ownerIds) {
    if (!ownerIds.length) where.push('1=0')
    else {
      where.push(`d.ownerId IN (${ownerIds.map(() => '?').join(',')})`)
      args.push(...ownerIds)
    }
  }
  return all<DealListRow>(
    `SELECT d.*, u.name ownerName, c.name companyName FROM Deal d
     LEFT JOIN User u ON u.id=d.ownerId LEFT JOIN Company c ON c.id=d.companyId
     WHERE ${where.join(' AND ')} ORDER BY d.position ASC, d.updatedAt DESC`,
    args
  )
}

export function listActivities(actor: ActorLike) {
  const owners = visibleOwnerIds(actor)
  const args: string[] = []
  let scope = ''
  if (owners) {
    if (!owners.length) scope = ' AND 1=0'
    else {
      scope = ` AND a.userId IN (${owners.map(() => '?').join(',')})`
      args.push(...owners)
    }
  }
  return all<ActivityListRow>(
    `SELECT a.id, a.type, a.title, a.body, a.createdAt, u.name userName
     FROM Activity a LEFT JOIN User u ON u.id = a.userId
     WHERE 1=1${scope} ORDER BY a.createdAt DESC LIMIT 100`,
    args
  )
}

export function listUsers() {
  return all<UserListRow>(
    `SELECT u.id, u.name, u.email, u.role, u.isActive, m.name managerName
     FROM User u LEFT JOIN User m ON m.id = u.managerId ORDER BY u.createdAt ASC`
  )
}
