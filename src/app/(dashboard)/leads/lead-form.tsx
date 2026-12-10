'use client'

import { useFormState } from 'react-dom'
import { LEAD_SOURCES, LEAD_STATUSES } from '@/lib/validation'
import { SOURCE_LABELS, STATUS_LABELS } from '@/lib/utils'
import { SubmitButton } from '@/components/client'
import type { FormState } from '@/app/actions/leads'

type LeadDefaults = {
  firstName?: string
  lastName?: string | null
  email?: string | null
  phone?: string | null
  jobTitle?: string | null
  status?: string
  source?: string
  companyName?: string | null
  notes?: string | null
  tags?: string | null
  id?: string
}

export function LeadForm({
  action,
  defaults = {},
  submitLabel = 'Save lead',
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  defaults?: LeadDefaults
  submitLabel?: string
}) {
  const [state, formAction] = useFormState(action, {} as FormState)
  const tags = defaults.tags ? (JSON.parse(defaults.tags) as string[]).join(', ') : ''

  return (
    <form action={formAction} id="lead-form" className="space-y-4">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="firstName">
            First name <span className="text-destructive">*</span>
          </label>
          <input id="firstName" name="firstName" required defaultValue={defaults.firstName} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="lastName">
            Last name
          </label>
          <input id="lastName" name="lastName" defaultValue={defaults.lastName ?? ''} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" defaultValue={defaults.email ?? ''} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">
            Phone
          </label>
          <input id="phone" name="phone" defaultValue={defaults.phone ?? ''} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="jobTitle">
            Job title
          </label>
          <input id="jobTitle" name="jobTitle" defaultValue={defaults.jobTitle ?? ''} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="companyName">
            Company
          </label>
          <input
            id="companyName"
            name="companyName"
            defaultValue={defaults.companyName ?? ''}
            className="input"
            placeholder="Creates the company if new"
          />
        </div>
        <div>
          <label className="label" htmlFor="status">
            Status
          </label>
          <select id="status" name="status" defaultValue={defaults.status ?? 'NEW'} className="input">
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="source">
            Source
          </label>
          <select id="source" name="source" defaultValue={defaults.source ?? 'OTHER'} className="input">
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="tags">
          Tags
        </label>
        <input id="tags" name="tags" defaultValue={tags} className="input" placeholder="hot, enterprise" />
        <p className="mt-1 text-xs text-muted-foreground">Separate tags with commas.</p>
      </div>
      <div>
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea id="notes" name="notes" rows={4} defaultValue={defaults.notes ?? ''} className="input" />
      </div>
      <div className="flex gap-2">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  )
}
