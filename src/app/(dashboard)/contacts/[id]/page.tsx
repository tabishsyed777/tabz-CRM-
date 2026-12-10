import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { isHidden } from '@/lib/guard'
import { all, get } from '@/lib/db'
import { formatDateTime, formatRelative } from '@/lib/utils'
import { Badge } from '@/components/ui'
import { deleteContactAction } from '@/app/actions/contacts'
import { DeleteButton } from '@/components/client'
import { hasPermission } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

type ContactRow = {
  id: string
  firstName: string
  lastName: string | null
  email: string | null
  phone: string | null
  jobTitle: string | null
  notes: string | null
  ownerId: string
  companyId: string | null
  leadId: string | null
  isPrimary: number
  createdAt: string
  deletedAt: string | null
}

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const contact = get<ContactRow>('SELECT * FROM Contact WHERE id = ?', [id])
  if (!contact || contact.deletedAt) notFound()
  if (isHidden(user, contact.ownerId)) notFound()

  const owner = get<{ name: string }>('SELECT name FROM User WHERE id = ?', [contact.ownerId])
  const company = contact.companyId
    ? get<{ id: string; name: string }>('SELECT id, name FROM Company WHERE id = ?', [contact.companyId])
    : null
  const deals = all<{ id: string; title: string; value: number; stage: string }>(
    'SELECT id, title, value, stage FROM Deal WHERE contactId = ? AND deletedAt IS NULL',
    [id]
  )
  const activities = all<{ id: string; title: string; body: string | null; createdAt: string }>(
    'SELECT id, title, body, createdAt FROM Activity WHERE contactId = ? ORDER BY createdAt DESC LIMIT 30',
    [id]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/contacts" className="text-sm text-muted-foreground hover:underline">
            ← Back to contacts
          </Link>
          <h1 className="mt-2 text-2xl font-semibold">
            {contact.firstName} {contact.lastName ?? ''}
          </h1>
          <p className="text-sm text-muted-foreground">
            {contact.jobTitle ?? 'No job title'} {company ? `· ${company.name}` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/contacts/${contact.id}/edit`} className="btn-secondary">
            Edit
          </Link>
          {hasPermission(user.role, 'record:delete') && (
            <DeleteButton
              action={deleteContactAction}
              id={contact.id}
              confirm={`Delete contact ${contact.firstName}?`}
              label="Delete"
            />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2" aria-labelledby="contact-details">
          <h2 id="contact-details" className="mb-3 text-sm font-semibold">
            Details
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Email</dt>
              <dd className="text-sm">{contact.email ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Phone</dt>
              <dd className="text-sm">{contact.phone ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Owner</dt>
              <dd className="text-sm">{owner?.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Created</dt>
              <dd className="text-sm">{formatDateTime(contact.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Primary</dt>
              <dd className="text-sm">{contact.isPrimary ? 'Yes' : 'No'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">From lead</dt>
              <dd className="text-sm">
                {contact.leadId ? (
                  <Link href={`/leads/${contact.leadId}`} className="text-primary hover:underline">
                    View original lead
                  </Link>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>
          {contact.notes && <p className="mt-4 whitespace-pre-wrap break-words text-sm">{contact.notes}</p>}
        </section>

        <div className="space-y-6">
          <section className="card p-5" aria-labelledby="contact-deals">
            <h2 id="contact-deals" className="mb-2 text-sm font-semibold">
              Deals
            </h2>
            {deals.length === 0 ? (
              <p className="text-sm text-muted-foreground">No deals linked.</p>
            ) : (
              <ul className="space-y-2">
                {deals.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link href={`/deals/${d.id}`} className="truncate hover:underline">
                      {d.title}
                    </Link>
                    <Badge tone="info">{d.stage}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card" aria-labelledby="contact-activity">
            <h2 id="contact-activity" className="border-b px-4 py-3 text-sm font-semibold">
              Activity
            </h2>
            {activities.length === 0 ? (
              <p className="px-4 py-4 text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              <ul className="divide-y">
                {activities.map((a) => (
                  <li key={a.id} className="px-4 py-3">
                    <p className="text-sm">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{formatRelative(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
