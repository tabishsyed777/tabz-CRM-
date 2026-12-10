import { NextResponse, type NextRequest } from 'next/server'

const SESSION_COOKIE = 'crm_session'
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/leads',
  '/contacts',
  '/deals',
  '/tasks',
  '/activities',
  '/reports',
  '/settings',
]

/**
 * Coarse-grained route protection: redirect unauthenticated users to /login.
 *
 * This is a UX guard only. Real authorisation (roles, record ownership) is
 * enforced server-side in every page/action/API route via src/lib/guard.ts,
 * because middleware alone must never be trusted for access control.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const needsAuth = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  if (!needsAuth) return NextResponse.next()

  const token = request.cookies.get(SESSION_COOKIE)?.value
  if (!token) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
}
