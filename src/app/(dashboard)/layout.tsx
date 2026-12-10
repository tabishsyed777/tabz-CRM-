import { redirect } from 'next/navigation'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { getSessionUser } from '@/lib/session'
import { logoutAction } from '@/app/actions/auth'
import { ThemeToggle } from '@/components/client'
import { initials, ROLE_LABELS } from '@/lib/utils'
import { hasPermission } from '@/lib/permissions'
import { MobileNav, SideNav } from './nav'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser()
  if (!user) redirect('/login')

  const theme = (await cookies()).get('theme')?.value
  const isAdmin = hasPermission(user.role, 'user:manage')
  const canSeeReports = true
  const canSeeSettings = isAdmin

  return (
    <div className={theme === 'dark' ? 'dark' : undefined}>
      <div className="min-h-screen bg-muted/20">
        <div className="flex">
          <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r bg-card lg:block">
            <SideNav isAdmin={isAdmin} canSeeReports={canSeeReports} canSeeSettings={canSeeSettings} />
          </aside>

          <div className="flex min-h-screen w-full flex-col">
            <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b bg-card/95 px-4 py-3 backdrop-blur">
              <div className="flex items-center gap-2">
                <MobileNav isAdmin={isAdmin} canSeeReports={canSeeReports} canSeeSettings={canSeeSettings} />
                <Link href="/dashboard" className="text-sm font-semibold lg:hidden">
                  CRM
                </Link>
              </div>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-medium leading-tight">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</p>
                </div>
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                  aria-hidden="true"
                >
                  {initials(user.name)}
                </span>
                <form action={logoutAction}>
                  <button type="submit" className="btn-secondary">
                    Sign out
                  </button>
                </form>
              </div>
            </header>

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
          </div>
        </div>
      </div>
    </div>
  )
}
