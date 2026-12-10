import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { isHidden } from '@/lib/guard'
import { getLead } from '@/lib/leads'
import { all, get } from '@/lib/db'
import { SOURCE_LABELS, STATUS_LABELS, formatDateTime, formatRelative } from '@/lib/utils'
import { StatusBadge } from '@/components/ui'
import { convertLeadAction, rescoreLeadAction } from '@/app/actions/leads'

export const dynamic = 'force-dynamic'

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const lead = getLead(id)
  if (!lead) notFound()
  // Hide others' records rather than revealing they exist.
  if (isHidden(user, lead.ownerId)) notFound()

  const activities = all<{ id: string; type: string; title: string; body: string | null; createdAt: string }>(
    'SELECT id, type, title, body, createdAt FROM Activity WHERE leadId = ? ORDER BY createdAt DESC LIMIT 50',
    [id]
  )
  const tasks = all<{ id: string; title: string; status: string; dueDate: string | null }>(
    'SELECT id, title, status, dueDate FROM Task WHERE leadId = ? ORDER BY createdAt DESC',
    [id]
  )
  const reasons = lead.scoreReasons ? (JSON.parse(lead.scoreReasons) as string[]) : []
  const linkedContact = lead.convertedContactId
    ? get<{ id: string }>('SELECT id FROM Contact WHERE id = ?', [lead.convertedContactId])
    : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/leads" className="text-sm text-muted-foreground hover:underline">
            ← Back to leads
          </Link>
          <h1 className="mt-2 text-2xl font-semibold">
            {lead.firstName} {lead.lastName ?? ''}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <StatusBadge status={lead.status} />
            <span>· {SOURCE_LABELS[lead.source] ?? lead.source}</span>
            <span>· Owner {lead.ownerName}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/leads/${lead.id}/edit`} className="btn-secondary">
            Edit
          </Link>
          {!lead.convertedContactId && (
            <form action={convertLeadAction}>
              <input type="hidden" name="id" value={lead.id} />
              <button type="submit" className="btn-primary">
                Convert to contact
              </button>
            </form>
          )}
          {linkedContact && (
            <Link href={`/contacts/${linkedContact.id}`} className="btn-secondary">
              View contact
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5" aria-labelledby="lead-details">
            <h2 id="lead-details" className="mb-3 text-sm font-semibold">
              Details
            </h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Email</dt>
                <dd className="text-sm">{lead.email ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Phone</dt>
                <dd className="text-sm">{lead.phone ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Job title</dt>
                <dd className="text-sm">{lead.jobTitle ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Company</dt>
                <dd className="text-sm">{lead.companyName ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Created</dt>
                <dd className="text-sm">{formatDateTime(lead.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Status</dt>
                <dd className="text-sm">{STATUS_LABELS[lead.status] ?? lead.status}</dd>
              </div>
            </dl>
            {lead.notes && (
              <div className="mt-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Notes</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{lead.notes}</p>
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="lead-timeline">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 id="lead-timeline" className="text-sm font-semibold">
                Activity timeline
              </h2>
              <Link href={`/activities/new?leadId=${lead.id}`} className="text-sm text-primary hover:underline">
                Log activity
              </Link>
            </div>
            {activities.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">No activity logged yet.</p>
            ) : (
              <ul className="divide-y">
                {activities.map((a) => (
                  <li key={a.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{a.title}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(a.createdAt)}</span>
                    </div>
                    {a.body && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{a.body}</p>}
                    <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{a.type}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5" aria-labelledby="lead-score">
            <div className="flex items-center justify-between">
              <h2 id="lead-score" className="text-sm font-semibold">
                Lead score
              </h2>
              <form action={rescoreLeadAction}>
                <input type="hidden" name="id" value={lead.id} />
                <button className="text-sm text-primary hover:underline" type="submit">
                  {lead.score === null ? 'Calculate' : 'Recalculate'}
                </button>
              </form>
            </div>
            {lead.score === null ? (
              <p className="mt-2 text-sm text-muted-foreground">Not scored yet.</p>
            ) : (
              <>
                <p className="mt-2 text-3xl font-semibold tabular-nums">{lead.score}</p>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {reasons.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="card p-5" aria-labelledby="lead-tasks">
            <h2 id="lead-tasks" className="mb-2 text-sm font-semibold">
              Tasks
            </h2>
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No follow-up tasks.</p>
            ) : (
              <ul className="space-y-2">
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{t.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{t.status.replace(/_/g, ' ')}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href={`/tasks/new?leadId=${lead.id}`} className="btn-secondary mt-3 w-full">
              Add task
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
