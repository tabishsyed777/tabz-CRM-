import Link from 'next/link'
import { createTaskAction } from '@/app/actions/tasks'
import { TaskForm } from '../task-form'

export const metadata = { title: 'New task · CRM' }
export const dynamic = 'force-dynamic'

export default async function NewTaskPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/tasks" className="text-sm text-muted-foreground hover:underline">
          ← Back to tasks
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">New task</h1>
      </div>
      <div className="card p-6">
        <TaskForm action={createTaskAction} leadId={sp.leadId} />
      </div>
    </div>
  )
}
