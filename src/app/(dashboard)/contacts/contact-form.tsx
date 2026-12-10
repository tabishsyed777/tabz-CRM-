'use client'

import { useFormState } from 'react-dom'
import { SubmitButton } from '@/components/client'
import type { FormState } from '@/app/actions/leads'

type Defaults = {
  id?: string
  firstName?: string
  lastName?: string | null
  email?: string | null
  phone?: string | null
  jobTitle?: string | null
  companyName?: string | null
  notes?: string | null
  isPrimary?: number
}

export function ContactForm({
  action,
  defaults = {},
  submitLabel = 'Save contact',
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  defaults?: Defaults
  submitLabel?: string
}) {
  const [state, formAction] = useFormState(action, {} as FormState)
  return (
    <form action={formAction} id="contact-form" className="space-y-4">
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
          <input id="companyName" name="companyName" defaultValue={defaults.companyName ?? ''} className="input" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isPrimary" defaultChecked={Boolean(defaults.isPrimary)} className="h-4 w-4" />
        Primary contact for this company
      </label>
      <div>
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea id="notes" name="notes" rows={4} defaultValue={defaults.notes ?? ''} className="input" />
      </div>
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  )
}
