import Link from 'next/link'
import { getSessionUser } from '@/lib/session'
import { visibleOwnerIds } from '@/lib/guard'
import { listContacts } from '@/lib/queries'
import { formatDate } from '@/lib/utils'
import { EmptyState, Pagination } from '@/components/ui'
import { SearchBox } from '@/components/client'

export const metadata = { title: 'Contacts · CRM' }
export const dynamic = 'force-dynamic'

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const user = await getSessionUser()
  if (!user) return null
  const sp = await searchParams
  const result = listContacts({
    page: Number(sp.page ?? 1) || 1,
    search: sp.search,
    ownerIds: visibleOwnerIds(user),
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Contacts</h1>
          <p className="text-sm text-muted-foreground">{result.total} contact(s) visible to you</p>
        </div>
        <Link href="/contacts/new" className="btn-primary">
          New contact
        </Link>
      </div>

      <SearchBox defaultValue={sp.search} placeholder="Search name or email…" />

      <div className="table-wrap">
        {result.rows.length === 0 ? (
          <EmptyState
            title="No contacts found"
            description="Create a contact, or convert a lead into one."
            action={
              <Link href="/contacts/new" className="btn-primary">
                New contact
              </Link>
            }
          />
        ) : (
          <>
            <table className="w-full">
              <caption className="sr-only">List of contacts</caption>
              <thead className="border-b bg-muted/50">
                <tr>
                  <th scope="col" className="th">
                    Name
                  </th>
                  <th scope="col" className="th">
                    Company
                  </th>
                  <th scope="col" className="th">
                    Job title
                  </th>
                  <th scope="col" className="th">
                    Owner
                  </th>
                  <th scope="col" className="th">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.rows.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/40">
                    <td className="td">
                      <Link href={`/contacts/${c.id}`} className="font-medium hover:underline">
                        {c.firstName} {c.lastName ?? ''}
                      </Link>
                      <div className="text-xs text-muted-foreground">{c.email ?? '—'}</div>
                    </td>
                    <td className="td">{c.companyName ?? '—'}</td>
                    <td className="td">{c.jobTitle ?? '—'}</td>
                    <td className="td">{c.ownerName ?? '—'}</td>
                    <td className="td text-muted-foreground">{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              total={result.total}
              pageSize={result.pageSize}
              basePath="/contacts"
              query={{ search: sp.search }}
            />
          </>
        )}
      </div>
    </div>
  )
}
