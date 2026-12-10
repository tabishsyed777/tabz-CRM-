'use client'

import { useFormState } from 'react-dom'
import { DEAL_STAGES } from '@/lib/validation'
import { STAGE_LABELS } from '@/lib/utils'
import { SubmitButton } from '@/components/client'
import type { FormState } from '@/app/actions/leads'

type Defaults = {
  id?: string
  title?: string
  value?: number
  stage?: string
  companyName?: string | null
  expectedCloseDate?: string | null
  lostReason?: string | null
}

export function DealForm({
  action,
  defaults = {},
  submitLabel = 'Save deal',
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  defaults?: Defaults
  submitLabel?: string
}) {
  const [state, formAction] = useFormState(action, {} as FormState)
  const closeDate = defaults.expectedCloseDate ? defaults.expectedCloseDate.slice(0, 10) : ''

  return (
    <form action={formAction} id="deal-form" className="space-y-4">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div>
        <label className="label" htmlFor="title">
          Deal title <span className="text-destructive">*</span>
        </label>
        <input id="title" name="title" required defaultValue={defaults.title} className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="value">
            Value (USD)
          </label>
          <input
            id="value"
            name="value"
            type="number"
            min="0"
            step="0.01"
            defaultValue={defaults.value ?? 0}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="stage">
            Stage
          </label>
          <select id="stage" name="stage" defaultValue={defaults.stage ?? 'NEW'} className="input">
            {DEAL_STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="companyName">
            Company
          </label>
          <input id="companyName" name="companyName" defaultValue={defaults.companyName ?? ''} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="expectedCloseDate">
            Expected close date
          </label>
          <input
            id="expectedCloseDate"
            name="expectedCloseDate"
            type="date"
            defaultValue={closeDate}
            className="input"
          />
        </div>
      </div>
      {defaults.id && (
        <div>
          <label className="label" htmlFor="lostReason">
            Lost reason (if lost)
          </label>
          <input id="lostReason" name="lostReason" defaultValue={defaults.lostReason ?? ''} className="input" />
        </div>
      )}
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  )
}
