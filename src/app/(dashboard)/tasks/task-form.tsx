'use client'

import { useFormState } from 'react-dom'
import { TASK_PRIORITIES } from '@/lib/validation'
import { SubmitButton } from '@/components/client'
import type { FormState } from '@/app/actions/leads'

export function TaskForm({
  action,
  leadId,
  submitLabel = 'Create task',
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  leadId?: string
  submitLabel?: string
}) {
  const [state, formAction] = useFormState(action, {} as FormState)
  const defaultDue = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)

  return (
    <form action={formAction} id="task-form" className="space-y-4">
      {leadId && <input type="hidden" name="leadId" value={leadId} />}
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div>
        <label className="label" htmlFor="title">
          Task <span className="text-destructive">*</span>
        </label>
        <input id="title" name="title" required className="input" placeholder="Call the buyer" />
      </div>
      <div>
        <label className="label" htmlFor="description">
          Description
        </label>
        <textarea id="description" name="description" rows={3} className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="priority">
            Priority
          </label>
          <select id="priority" name="priority" defaultValue="MEDIUM" className="input">
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0) + p.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="dueDate">
            Due date
          </label>
          <input id="dueDate" name="dueDate" type="date" defaultValue={defaultDue} className="input" />
        </div>
      </div>
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  )
}
