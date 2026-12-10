import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Badge({
  children,
  tone = 'default',
  className,
}: {
  children: React.ReactNode
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'muted'
  className?: string
}) {
  const tones: Record<string, string> = {
    default: 'bg-secondary text-secondary-foreground',
    success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
    warning: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    danger: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
    muted: 'bg-muted text-muted-foreground',
  }
  return <span className={cn('badge', tones[tone], className)}>{children}</span>
}

const STAGE_TONE: Record<string, 'info' | 'warning' | 'success' | 'danger' | 'muted' | 'default'> = {
  NEW: 'info',
  CONTACTED: 'default',
  QUALIFIED: 'warning',
  PROPOSAL: 'info',
  WON: 'success',
  LOST: 'danger',
}

export function StageBadge({ stage }: { stage: string }) {
  return <Badge tone={STAGE_TONE[stage] ?? 'muted'}>{stage.charAt(0) + stage.slice(1).toLowerCase()}</Badge>
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'CONVERTED' || status === 'DONE'
      ? 'success'
      : status === 'UNQUALIFIED'
        ? 'danger'
        : status === 'QUALIFIED' || status === 'IN_PROGRESS'
          ? 'warning'
          : 'info'
  return <Badge tone={tone as 'success'}>{status.replace(/_/g, ' ').toLowerCase()}</Badge>
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <p className="text-base font-medium">{title}</p>
      {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  basePath,
  query,
}: {
  page: number
  pageCount: number
  total: number
  pageSize: number
  basePath: string
  query: Record<string, string | undefined>
}) {
  const href = (p: number) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(query)) if (v) params.set(k, v)
    params.set('page', String(p))
    return `${basePath}?${params.toString()}`
  }
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 border-t px-4 py-3 text-sm sm:flex-row"
    >
      <p className="text-muted-foreground">
        Showing <span className="font-medium text-foreground">{from}</span>–
        <span className="font-medium text-foreground">{to}</span> of{' '}
        <span className="font-medium text-foreground">{total}</span>
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link className="btn-secondary" href={href(page - 1)}>
            Previous
          </Link>
        ) : (
          <span className="btn-secondary pointer-events-none opacity-50" aria-disabled="true">
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link className="btn-secondary" href={href(page + 1)}>
            Next
          </Link>
        ) : (
          <span className="btn-secondary pointer-events-none opacity-50" aria-disabled="true">
            Next
          </span>
        )}
      </div>
    </nav>
  )
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string
  value: string | number
  hint?: string
  tone?: 'default' | 'warning' | 'success'
}) {
  const border =
    tone === 'warning' ? 'border-l-4 border-l-amber-500' : tone === 'success' ? 'border-l-4 border-l-emerald-500' : ''
  return (
    <div className={cn('card p-4', border)}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
