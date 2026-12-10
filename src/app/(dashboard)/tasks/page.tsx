import Link from 'next/link'
import { getSessionUser } from '@/lib/session'
import { cycleTaskStatusAction } from '@/app/actions/tasks'
import { listTasks } from '@/lib/queries'
import { formatDate, isOverdue } from '@/lib/utils'
import { Badge, EmptyState } from '@/components/ui'
import { SubmitButton } from '@/components/client'

export const metadata = { title: 'Tasks · CRM' }
export const dynamic = 'force-dynamic'

const FILTERS = [
  { key: undefined, label: 'Open' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This week' },
  { key: 'none', label: 'No date' },
  { key: 'done', label: 'Done' },
]

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const user = await getSessionUser()
  if (!user) return null
  const sp = await searchParams
  const tasks = listTasks(user, sp.filter)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Tasks</h1>
          <p className="text-sm text-muted-foreground">Follow-ups assigned to you and your team</p>
        </div>
        <Link href="/tasks/new" className="btn-primary">
          New task
        </Link>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label="Task filters">
        {FILTERS.map((f) => {
          const active = (sp.filter ?? '') === (f.key ?? '')
          const href = f.key ? `/tasks?filter=${f.key}` : '/tasks'
          return (
            <Link
              key={f.label}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={active ? 'btn-primary' : 'btn-secondary'}
            >
              {f.label}
            </Link>
          )
        })}
      </nav>

      <div className="table-wrap">
        {tasks.length === 0 ? (
          <EmptyState
            title="No tasks here"
            description="Nothing matches this filter. Create a task to stay on top of follow-ups."
            action={
              <Link href="/tasks/new" className="btn-primary">
                New task
              </Link>
            }
          />
        ) : (
          <table className="w-full">
            <caption className="sr-only">List of tasks</caption>
            <thead className="border-b bg-muted/50">
              <tr>
                <th scope="col" className="th">
                  Task
                </th>
                <th scope="col" className="th">
                  Priority
                </th>
                <th scope="col" className="th">
                  Due
                </th>
                <th scope="col" className="th">
                  Assignee
                </th>
                <th scope="col" className="th">
                  Status
                </th>
                <th scope="col" className="th">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-muted/40">
                  <td className="td">
                    <span className={t.status === 'DONE' ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
                    {t.leadName && <div className="text-xs text-muted-foreground">{t.leadName.trim()}</div>}
                  </td>
                  <td className="td">
                    <Badge tone={t.priority === 'HIGH' ? 'danger' : t.priority === 'MEDIUM' ? 'warning' : 'muted'}>
                      {t.priority.toLowerCase()}
                    </Badge>
                  </td>
                  <td className={`td ${isOverdue(t.dueDate, t.status) ? 'font-medium text-destructive' : ''}`}>
                    {formatDate(t.dueDate)}
                  </td>
                  <td className="td">{t.assigneeName ?? '—'}</td>
                  <td className="td">
                    <Badge tone={t.status === 'DONE' ? 'success' : t.status === 'IN_PROGRESS' ? 'warning' : 'info'}>
                      {t.status.replace(/_/g, ' ').toLowerCase()}
                    </Badge>
                  </td>
                  <td className="td text-right">
                    <form action={cycleTaskStatusAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <SubmitButton className="text-sm font-medium text-primary hover:underline" pendingLabel="…">
                        {t.status === 'DONE' ? 'Reopen' : t.status === 'IN_PROGRESS' ? 'Complete' : 'Start'}
                      </SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
