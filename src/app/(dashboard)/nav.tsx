'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { cn } from '@/lib/utils'

type NavProps = {
  isAdmin: boolean
  canSeeReports: boolean
  canSeeSettings: boolean
}

const items = (p: NavProps) => [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/leads', label: 'Leads' },
  { href: '/contacts', label: 'Contacts' },
  { href: '/deals', label: 'Pipeline' },
  { href: '/tasks', label: 'Tasks' },
  { href: '/activities', label: 'Activities' },
  ...(p.canSeeReports ? [{ href: '/reports', label: 'Reports' }] : []),
  ...(p.canSeeSettings ? [{ href: '/settings', label: 'Settings' }] : []),
]

function useIsActive(href: string) {
  const pathname = usePathname()
  return pathname === href || pathname.startsWith(`${href}/`)
}

function LinkList({ props, onNavigate }: { props: NavProps; onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <ul className="space-y-1">
      {items(props).map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function SideNav(props: NavProps) {
  return (
    <nav aria-label="Main" className="flex h-full flex-col p-3">
      <Link href="/dashboard" className="mb-4 block px-3 text-lg font-semibold">
        CRM
      </Link>
      <LinkList props={props} />
    </nav>
  )
}

export function MobileNav(props: NavProps) {
  const [open, setOpen] = useState(false)
  useIsActive('/dashboard')
  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="btn-ghost"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">{open ? '✕' : '☰'}</span>
      </button>
      {open && (
        <div id="mobile-nav" className="absolute left-0 top-full z-30 w-64 border-r border-b bg-card p-3 shadow-lg">
          <LinkList props={props} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}
