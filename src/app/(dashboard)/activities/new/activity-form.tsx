'use client'

import { useFormState } from 'react-dom'
import { ACTIVITY_TYPES } from '@/lib/validation'
import { SubmitButton } from '@/components/client'
import type { FormState } from '@/app/actions/leads'

export function ActivityForm({
  action,
  leads,
  defaultLeadId,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  leads: { id: string; firstName: string; lastName: string | null }[]
  defaultLeadId?: string
}) {
  const [state, formAction] = useFormState(action, {} as FormState)
  return (
    <form action={formAction} id="activity-form" className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="type">
            Type
          </label>
          <select id="type" name="type" defaultValue="NOTE" className="input">
            {ACTIVITY_TYPES.filter((t) => t !== 'SYSTEM' && t !== 'STAGE_CHANGE').map((t) => (
              <option key={t} value={t}>
                {t.charAt(0) + t.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="leadId">
            Related lead
          </label>
          <select id="leadId" name="leadId" defaultValue={defaultLeadId ?? ''} className="input">
            <option value="">None</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.firstName} {l.lastName ?? ''}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="title">
          Summary <span className="text-destructive">*</span>
        </label>
        <input id="title" name="title" required className="input" placeholder="Discovery call completed" />
      </div>
      <div>
        <label className="label" htmlFor="body">
          Notes
        </label>
        <textarea id="body" name="body" rows={4} className="input" />
      </div>
      <SubmitButton>Log activity</SubmitButton>
    </form>
  )
}
