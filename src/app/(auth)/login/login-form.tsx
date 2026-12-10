'use client'

import { useFormState } from 'react-dom'
import { loginAction, type LoginState } from '@/app/actions/auth'
import { SubmitButton } from '@/components/client'

const initial: LoginState = {}

export function LoginForm() {
  const [state, formAction] = useFormState(loginAction, initial)

  return (
    <form action={formAction} id="login-form" className="space-y-4" noValidate>
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="input"
          placeholder="you@company.com"
        />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          placeholder="••••••••"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="remember" className="h-4 w-4 rounded border-input" />
        Remember me for 30 days
      </label>
      <SubmitButton className="btn-primary w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  )
}
