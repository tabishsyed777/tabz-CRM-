import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number, currency = 'USD', locale = 'en-US'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(Number(value) || 0)
  } catch {
    // Unknown currency code: fall back to a plain number + code.
    return `${currency} ${(Number(value) || 0).toFixed(2)}`
  }
}

/** Round to cents to avoid float drift in totals. */
export function roundMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

export function formatDate(input: string | Date | null | undefined, locale = 'en-US'): string {
  if (!input) return '—'
  const d = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d)
}

export function formatDateTime(input: string | Date | null | undefined, locale = 'en-US'): string {
  if (!input) return '—'
  const d = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

/** "in 3 days" / "2 days ago" */
export function formatRelative(input: string | Date | null | undefined): string {
  if (!input) return '—'
  const d = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(d.getTime())) return '—'
  const diffMs = d.getTime() - Date.now()
  const abs = Math.abs(diffMs)
  const minutes = Math.round(abs / 60000)
  const fmt = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (minutes < 60) return fmt.format(Math.round(diffMs / 60000), 'minute')
  const hours = Math.round(diffMs / 3_600_000)
  if (Math.abs(hours) < 24) return fmt.format(hours, 'hour')
  const days = Math.round(diffMs / 86_400_000)
  if (Math.abs(days) < 30) return fmt.format(days, 'day')
  const months = Math.round(days / 30)
  if (Math.abs(months) < 12) return fmt.format(months, 'month')
  return fmt.format(Math.round(days / 365), 'year')
}

export function isOverdue(dueDate: string | null | undefined, status?: string): boolean {
  if (!dueDate || status === 'DONE') return false
  const d = new Date(dueDate)
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now()
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

export function toNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

export const STAGE_LABELS: Record<string, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  PROPOSAL: 'Proposal',
  WON: 'Won',
  LOST: 'Lost',
}

export const STAGE_PROBABILITY: Record<string, number> = {
  NEW: 10,
  CONTACTED: 25,
  QUALIFIED: 50,
  PROPOSAL: 75,
  WON: 100,
  LOST: 0,
}

export const SOURCE_LABELS: Record<string, string> = {
  WEBSITE: 'Website',
  REFERRAL: 'Referral',
  META_ADS: 'Meta Ads',
  COLD_OUTREACH: 'Cold outreach',
  EVENT: 'Event',
  OTHER: 'Other',
}

export const STATUS_LABELS: Record<string, string> = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  UNQUALIFIED: 'Unqualified',
  CONVERTED: 'Converted',
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  SALES_REP: 'Sales rep',
}
