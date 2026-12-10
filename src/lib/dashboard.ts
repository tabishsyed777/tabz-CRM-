import { all, get } from './db'
import { roundMoney } from './utils'

/** Build a (?,?,?) placeholder list. */
function inList(ids: string[] | null): { sql: string; params: string[] } {
  if (ids === null) return { sql: '', params: [] }
  if (ids.length === 0) return { sql: ' AND 1 = 0', params: [] }
  return { sql: ` AND ownerId IN (${ids.map(() => '?').join(',')})`, params: ids }
}

export type DashboardStats = {
  pipelineValue: number
  openDeals: number
  wonValue: number
  wonCount: number
  lostCount: number
  conversionRate: number
  totalLeads: number
  convertedLeads: number
  overdueTasks: number
  openTasks: number
}

export function getStats(ownerIds: string[] | null): DashboardStats {
  const scope = inList(ownerIds)

  const pipeline = get<{ total: number | null; c: number }>(
    `SELECT COALESCE(SUM(value),0) as total, COUNT(*) as c FROM Deal
     WHERE deletedAt IS NULL AND stage NOT IN ('WON','LOST')${scope.sql}`,
    scope.params
  )
  const won = get<{ total: number | null; c: number }>(
    `SELECT COALESCE(SUM(value),0) as total, COUNT(*) as c FROM Deal
     WHERE deletedAt IS NULL AND stage = 'WON'${scope.sql}`,
    scope.params
  )
  const lost = get<{ c: number }>(
    `SELECT COUNT(*) as c FROM Deal WHERE deletedAt IS NULL AND stage = 'LOST'${scope.sql}`,
    scope.params
  )
  const leads = get<{ c: number; conv: number }>(
    `SELECT COUNT(*) as c, COALESCE(SUM(CASE WHEN status = 'CONVERTED' THEN 1 ELSE 0 END),0) as conv
     FROM Lead WHERE deletedAt IS NULL${scope.sql}`,
    scope.params
  )
  const tasks = get<{ overdue: number; open: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN status != 'DONE' AND dueDate IS NOT NULL AND dueDate < ? THEN 1 ELSE 0 END),0) as overdue,
       COALESCE(SUM(CASE WHEN status != 'DONE' THEN 1 ELSE 0 END),0) as open
     FROM Task WHERE 1=1${scope.sql.replace('ownerId', 'assigneeId')}`,
    [new Date().toISOString(), ...scope.params]
  )

  const wonCount = won?.c ?? 0
  const lostCount = lost?.c ?? 0
  const decided = wonCount + lostCount

  return {
    pipelineValue: roundMoney(pipeline?.total ?? 0),
    openDeals: pipeline?.c ?? 0,
    wonValue: roundMoney(won?.total ?? 0),
    wonCount,
    lostCount,
    conversionRate: decided === 0 ? 0 : Math.round((wonCount / decided) * 100),
    totalLeads: leads?.c ?? 0,
    convertedLeads: leads?.conv ?? 0,
    overdueTasks: tasks?.overdue ?? 0,
    openTasks: tasks?.open ?? 0,
  }
}

export function getLeadSourceBreakdown(ownerIds: string[] | null) {
  const scope = inList(ownerIds).sql
  const params = inList(ownerIds).params
  return all<{ source: string; c: number }>(
    `SELECT source, COUNT(*) as c FROM Lead WHERE deletedAt IS NULL${scope} GROUP BY source ORDER BY c DESC`,
    params
  )
}

export function getPipelineByStage(ownerIds: string[] | null) {
  const scope = inList(ownerIds)
  return all<{ stage: string; c: number; total: number }>(
    `SELECT stage, COUNT(*) as c, COALESCE(SUM(value),0) as total FROM Deal
     WHERE deletedAt IS NULL${scope.sql} GROUP BY stage`,
    scope.params
  )
}

export function getRecentDeals(ownerIds: string[] | null, limit = 5) {
  const scope = inList(ownerIds)
  return all<{ id: string; title: string; value: number; stage: string; companyName: string | null }>(
    `SELECT d.id, d.title, d.value, d.stage, c.name as companyName
     FROM Deal d LEFT JOIN Company c ON c.id = d.companyId
     WHERE d.deletedAt IS NULL${scope.sql.replace('ownerId', 'd.ownerId')}
     ORDER BY d.updatedAt DESC LIMIT ?`,
    [...scope.params, limit]
  )
}

export function getOverdueTasks(ownerIds: string[] | null, limit = 5) {
  const scope = inList(ownerIds)
  return all<{ id: string; title: string; dueDate: string; priority: string }>(
    `SELECT id, title, dueDate, priority FROM Task
     WHERE status != 'DONE' AND dueDate IS NOT NULL AND dueDate < ?${scope.sql.replace('ownerId', 'assigneeId')}
     ORDER BY dueDate ASC LIMIT ?`,
    [new Date().toISOString(), ...scope.params, limit]
  )
}

export function getActivityFeed(ownerIds: string[] | null, limit = 10) {
  const scope = inList(ownerIds)
  return all<{ id: string; type: string; title: string; createdAt: string; userName: string | null }>(
    `SELECT a.id, a.type, a.title, a.createdAt, u.name as userName
     FROM Activity a
     LEFT JOIN User u ON u.id = a.userId
     LEFT JOIN Lead l ON l.id = a.leadId
     WHERE 1=1${scope.sql ? scope.sql.replace('ownerId', 'COALESCE(l.ownerId, a.userId)') : ''}
     ORDER BY a.createdAt DESC LIMIT ?`,
    [...scope.params, limit]
  )
}

export type TeamPerformance = {
  id: string
  name: string
  role: string
  leads: number
  won: number
  wonValue: number
  pipeline: number
}

export function getTeamPerformance(ownerIds: string[] | null): TeamPerformance[] {
  const ids = ownerIds ?? all<{ id: string }>('SELECT id FROM User WHERE isActive = 1').map((r) => r.id)
  if (!ids.length) return []
  const placeholders = ids.map(() => '?').join(',')
  return all<TeamPerformance>(
    `SELECT u.id, u.name, u.role,
       (SELECT COUNT(*) FROM Lead l WHERE l.ownerId = u.id AND l.deletedAt IS NULL) as leads,
       (SELECT COUNT(*) FROM Deal d WHERE d.ownerId = u.id AND d.deletedAt IS NULL AND d.stage = 'WON') as won,
       (SELECT COALESCE(SUM(d.value),0) FROM Deal d WHERE d.ownerId = u.id AND d.deletedAt IS NULL AND d.stage = 'WON') as wonValue,
       (SELECT COALESCE(SUM(d.value),0) FROM Deal d WHERE d.ownerId = u.id AND d.deletedAt IS NULL AND d.stage NOT IN ('WON','LOST')) as pipeline
     FROM User u WHERE u.id IN (${placeholders}) ORDER BY wonValue DESC`,
    ids
  ).map((r) => ({ ...r, wonValue: roundMoney(r.wonValue), pipeline: roundMoney(r.pipeline) }))
}
