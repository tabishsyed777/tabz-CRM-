'use client'

import { useFormState } from 'react-dom'
import { ROLES } from '@/lib/validation'
import { ROLE_LABELS } from '@/lib/utils'
import { SubmitButton } from '@/components/client'
import type { FormState } from '@/app/actions/leads'
import { updateUserAction as updateUserActionRef } from '@/app/actions/admin'

export function ProfileForm({
  action,
  name,
  email,
  role,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  name: string
  email: string
  role: string
}) {
  const [state, formAction] = useFormState(action, {} as FormState)
  return (
    <form action={formAction} id="settings-form" className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">
            Name
          </label>
          <input id="name" name="name" defaultValue={name} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="email-readonly">
            Email
          </label>
          <input id="email-readonly" defaultValue={email} className="input" readOnly disabled />
        </div>
        <div>
          <label className="label" htmlFor="timezone">
            Timezone
          </label>
          <input id="timezone" name="timezone" defaultValue="UTC" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="currency">
            Currency
          </label>
          <input id="currency" name="currency" defaultValue="USD" maxLength={3} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="password">
            New password
          </label>
          <input id="password" name="password" type="password" className="input" placeholder="Leave blank to keep current" />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Your role: {ROLE_LABELS[role] ?? role}</p>
      <SubmitButton>Save profile</SubmitButton>
    </form>
  )
}

export function UserForm({
  action,
  managers,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>
  managers: { id: string; name: string }[]
}) {
  const [state, formAction] = useFormState(action, {} as FormState)
  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="new-name">
            Name
          </label>
          <input id="new-name" name="name" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="new-email">
            Email
          </label>
          <input id="new-email" name="email" type="email" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="new-password">
            Temporary password
          </label>
          <input id="new-password" name="password" type="password" required minLength={8} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="new-role">
            Role
          </label>
          <select id="new-role" name="role" defaultValue="SALES_REP" className="input">
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="new-manager">
            Manager
          </label>
          <select id="new-manager" name="managerId" defaultValue="" className="input">
            <option value="">None</option>
            {managers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <SubmitButton>Create user</SubmitButton>
    </form>
  )
}

export function UserRowForm({
  id,
  name,
  role,
  isActive,
  self,
}: {
  id: string
  name: string
  role: string
  isActive: boolean
  self: boolean
}) {
  const [state, formAction] = useFormState(updateUserActionRef, {} as FormState)
  return (
    <form action={formAction} id={`user-row-${id}`} className="grid items-end gap-3 sm:grid-cols-5">
      {state.error && (
        <p role="alert" className="sm:col-span-5 rounded-md bg-red-50 p-2 text-xs text-red-700">
          {state.error}
        </p>
      )}
      <input type="hidden" name="id" value={id} />
      <div>
        <label className="label text-xs" htmlFor={`name-${id}`}>
          Name
        </label>
        <input id={`name-${id}`} name="name" defaultValue={name} className="input" />
      </div>
      <div>
        <label className="label text-xs" htmlFor={`role-${id}`}>
          Role
        </label>
        <select id={`role-${id}`} name="role" defaultValue={role} className="input" disabled={self}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label text-xs" htmlFor={`pwd-${id}`}>
          Reset password
        </label>
        <input id={`pwd-${id}`} name="password" type="password" className="input" placeholder="Optional" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={isActive} />
        Active
      </label>
      <SubmitButton className="btn-secondary">Save</SubmitButton>
    </form>
  )
}

