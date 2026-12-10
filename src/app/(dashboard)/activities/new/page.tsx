import Link from 'next/link'
import { get } from '@/lib/db'
import { getSessionUser } from '@/lib/session'
import { visibleOwnerIds } from '@/lib/guard'
import { createActivityAction } from '@/app/actions/activities'
import { ActivityForm } from './activity-form'

export const metadata = { title: 'Log activity · CRM' }
export const dynamic = 'force-dynamic'

export default async function NewActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const user = await getSessionUser()
  if (!user) return null

  const owners = visibleOwnerIds(user)
  const scope = owners
    ? owners.length
      ? ` AND ownerId IN (${owners.map(() => '?').join(',')})`
      : ' AND 1=0'
    : ''
  const leads = (await import('@/lib/db')).all<{ id: string; firstName: string; lastName: string | null }>(
    `SELECT id, firstName, lastName FROM Lead WHERE deletedAt IS NULL${scope} ORDER BY createdAt DESC LIMIT 100`,
    owners ?? []
  )
  const preselected = sp.leadId ? get<{ id: string }>('SELECT id FROM Lead WHERE id = ?', [sp.leadId]) : null

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/activities" className="text-sm text-muted-foreground hover:underline">
          ← Back to activities
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Log activity</h1>
      </div>
      <div className="card p-6">
        <ActivityForm action={createActivityAction} leads={leads} defaultLeadId={preselected?.id} />
      </div>
    </div>
  )
}
