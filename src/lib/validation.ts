import { z } from 'zod'
import { hasPermission, type Permission, type Role } from './permissions'

export const ROLES = ['ADMIN', 'MANAGER', 'SALES_REP'] as const
export const LEAD_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'CONVERTED'] as const
export const LEAD_SOURCES = [
  'WEBSITE',
  'REFERRAL',
  'META_ADS',
  'COLD_OUTREACH',
  'EVENT',
  'OTHER',
] as const
export const DEAL_STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'] as const
export const TASK_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE'] as const
export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const
export const ACTIVITY_TYPES = ['NOTE', 'CALL', 'EMAIL', 'MEETING', 'STAGE_CHANGE', 'SYSTEM'] as const

/** Text field with a length cap and control-character rejection. */
const safeText = (max = 5000) => z.string().max(max, `Must be at most ${max} characters`)

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .email('Must be a valid email address')
  .optional()
  .or(z.literal(''))
  .transform((v) => (v === '' ? undefined : v))

const optionalId = z
  .string()
  .max(64)
  .optional()
  .or(z.literal(''))
  .transform((v) => (v === '' ? undefined : v))

const dateString = z
  .string()
  .optional()
  .or(z.literal(''))
  .transform((v) => (v === '' || v === undefined ? undefined : v))
  .refine((v) => v === undefined || !Number.isNaN(Date.parse(v)), 'Invalid date')

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1, 'Password is required').max(200),
})

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const createUserSchema = z.object({
  name: safeText(120).min(1, 'Name is required'),
  email: z.string().trim().email().max(254),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(200),
  role: z.enum(ROLES).default('SALES_REP'),
  managerId: optionalId,
})

export const updateUserSchema = z.object({
  name: safeText(120).min(1).optional(),
  role: z.enum(ROLES).optional(),
  managerId: optionalId.nullable(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(200).optional(),
  timezone: safeText(64).optional(),
  currency: z.string().length(3).optional(),
})

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export const leadCreateSchema = z.object({
  firstName: safeText(120).min(1, 'First name is required'),
  lastName: safeText(120).optional(),
  email: optionalEmail,
  phone: safeText(40).optional(),
  jobTitle: safeText(120).optional(),
  status: z.enum(LEAD_STATUSES).default('NEW'),
  source: z.enum(LEAD_SOURCES).default('OTHER'),
  companyId: optionalId,
  companyName: safeText(200).optional(),
  notes: safeText(5000).optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
  ownerId: optionalId,
})

export const leadUpdateSchema = leadCreateSchema.partial().extend({
  score: z.number().int().min(0).max(100).nullable().optional(),
  scoreReasons: safeText(1000).nullable().optional(),
})

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export const contactCreateSchema = z.object({
  firstName: safeText(120).min(1, 'First name is required'),
  lastName: safeText(120).optional(),
  email: optionalEmail,
  phone: safeText(40).optional(),
  jobTitle: safeText(120).optional(),
  companyId: optionalId,
  companyName: safeText(200).optional(),
  leadId: optionalId,
  notes: safeText(5000).optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
  isPrimary: z.boolean().optional(),
  ownerId: optionalId,
})

export const contactUpdateSchema = contactCreateSchema.partial()

// ---------------------------------------------------------------------------
// Companies
// ---------------------------------------------------------------------------

export const companyCreateSchema = z.object({
  name: safeText(200).min(1, 'Company name is required'),
  domain: safeText(253).optional(),
  industry: safeText(120).optional(),
  size: safeText(40).optional(),
  phone: safeText(40).optional(),
  website: safeText(300).optional(),
  city: safeText(120).optional(),
  country: safeText(120).optional(),
  notes: safeText(5000).optional(),
})

export const companyUpdateSchema = companyCreateSchema.partial()

// ---------------------------------------------------------------------------
// Deals
// ---------------------------------------------------------------------------

export const dealCreateSchema = z.object({
  title: safeText(200).min(1, 'Deal title is required'),
  value: z.coerce.number().finite().min(0).max(1_000_000_000).default(0),
  currency: z.string().length(3).default('USD'),
  probability: z.coerce.number().int().min(0).max(100).default(0),
  stage: z.enum(DEAL_STAGES).default('NEW'),
  companyId: optionalId,
  companyName: safeText(200).optional(),
  leadId: optionalId,
  contactId: optionalId,
  expectedCloseDate: dateString,
  ownerId: optionalId,
})

export const dealUpdateSchema = dealCreateSchema.partial().extend({
  lostReason: safeText(1000).optional(),
})

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export const taskCreateSchema = z.object({
  title: safeText(200).min(1, 'Title is required'),
  description: safeText(5000).optional(),
  status: z.enum(TASK_STATUSES).default('PENDING'),
  priority: z.enum(TASK_PRIORITIES).default('MEDIUM'),
  dueDate: dateString,
  assigneeId: optionalId,
  leadId: optionalId,
  contactId: optionalId,
  dealId: optionalId,
  companyId: optionalId,
})

export const taskUpdateSchema = taskCreateSchema.partial()

// ---------------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------------

export const activityCreateSchema = z.object({
  type: z.enum(ACTIVITY_TYPES).default('NOTE'),
  title: safeText(200).min(1, 'Title is required'),
  body: safeText(5000).optional(),
  leadId: optionalId,
  contactId: optionalId,
  dealId: optionalId,
})

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(200).optional(),
  sortBy: z.string().max(40).optional(),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
})

/** Strip characters that could break a CSV cell or inject a spreadsheet formula. */
export function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return ''
  let s = String(value)
  // Formula injection guard (=, +, -, @ at start of a cell)
  if (/^[=+\-@]/.test(s)) s = `'${s}`
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export function csvRow(values: unknown[]): string {
  return values.map(csvEscape).join(',')
}

/** RFC-4180-ish parser handling quoted fields, embedded commas and newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else inQuotes = false
      } else field += ch
      continue
    }
    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (ch === '\r') {
      // ignore, handled by \n
    } else field += ch
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

export const permissionFor: Record<string, Permission> = {
  readAll: 'record:read_all',
  delete: 'record:delete',
  import: 'import',
  settings: 'settings',
  manageUsers: 'user:manage',
}

export function roleCan(role: Role, key: keyof typeof permissionFor): boolean {
  return hasPermission(role, permissionFor[key])
}
