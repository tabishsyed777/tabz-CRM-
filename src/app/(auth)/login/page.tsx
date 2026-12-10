import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { LoginForm } from './login-form'

export const metadata = { title: 'Sign in · CRM' }

export default async function LoginPage() {
  const user = await getSessionUser()
  if (user) redirect('/dashboard')

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold">CRM</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to continue</p>
        </div>
        <div className="card p-6">
          <LoginForm />
        </div>
        <div className="mt-4 rounded-md border border-dashed p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Demo accounts (fictional data)</p>
          <p className="mt-1">admin@demo.com · manager@demo.com · rep1@demo.com</p>
          <p>Password for all: password123</p>
        </div>
      </div>
    </main>
  )
}
