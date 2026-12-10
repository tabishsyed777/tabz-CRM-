import Link from 'next/link'
import { getSessionUser } from '@/lib/session'
import { listActivities } from '@/lib/queries'
import { formatRelative } from '@/lib/utils'
import { Badge, EmptyState } from '@/components/ui'

export const metadata = { title: 'Activities · CRM' }
export const dynamic = 'force-dynamic'

export default async function ActivitiesPage() {
  const user = await getSessionUser()
  if (!user) return null
  const activities = listActivities(user)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Activities</h1>
          <p className="text-sm text-muted-foreground">Calls, emails, notes and meetings</p>
        </div>
        <Link href="/activities/new" className="btn-primary">
          Log activity
        </Link>
      </div>

      <div className="card">
        {activities.length === 0 ? (
          <EmptyState
            title="No activity logged"
            description="Log a call, email or note to build a timeline."
            action={
              <Link href="/activities/new" className="btn-primary">
                Log activity
              </Link>
            }
          />
        ) : (
          <ul className="divide-y">
            {activities.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="muted">{a.type.toLowerCase()}</Badge>
                    <p className="truncate text-sm font-medium">{a.title}</p>
                  </div>
                  {a.body && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{a.body}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">{a.userName ?? 'System'}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
