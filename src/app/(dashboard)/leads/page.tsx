import Link from 'next/link'
import { getSessionUser } from '@/lib/session'
import { visibleOwnerIds } from '@/lib/guard'
import { listLeads } from '@/lib/leads'
import { LEAD_SOURCES, LEAD_STATUSES } from '@/lib/validation'
import { SOURCE_LABELS, STATUS_LABELS, formatDate } from '@/lib/utils'
import { EmptyState, Pagination, StatusBadge } from '@/components/ui'
import { FilterSelect, SearchBox } from '@/components/client'
import { DeleteButton } from '@/components/client'
import { deleteLeadAction } from '@/app/actions/leads'
import { hasPermission } from '@/lib/permissions'

export const metadata = { title: 'Leads · CRM' }
export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | undefined>>

export default async function LeadsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getSessionUser()
  if (!user) return null
  const sp = await searchParams
  const page = Number(sp.page ?? 1) || 1
  const result = listLeads({
    page,
    pageSize: 20,
    search: sp.search,
    status: sp.status,
    source: sp.source,
    sortBy: sp.sortBy,
    sortDir: sp.sortDir === 'asc' ? 'asc' : 'desc',
    ownerIds: visibleOwnerIds(user),
  })
  const canDelete = hasPermission(user.role, 'record:delete')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Leads</h1>
          <p className="text-sm text-muted-foreground">{result.total} lead(s) visible to you</p>
        </div>
        <div className="flex gap-2">
          <Link href="/leads/import" className="btn-secondary">
            Import CSV
          </Link>
          <Link href="/leads/new" className="btn-primary">
            New lead
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <SearchBox defaultValue={sp.search} placeholder="Search name, email, phone…" />
        <FilterSelect
          name="status"
          label="Filter by status"
          value={sp.status}
          options={[{ value: '', label: 'All statuses' }, ...LEAD_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))]}
        />
        <FilterSelect
          name="source"
          label="Filter by source"
          value={sp.source}
          options={[{ value: '', label: 'All sources' }, ...LEAD_SOURCES.map((s) => ({ value: s, label: SOURCE_LABELS[s] }))]}
        />
      </div>

      <div className="table-wrap">
        {result.rows.length === 0 ? (
          <EmptyState
            title="No leads found"
            description="Try clearing your filters, or create your first lead."
            action={
              <Link href="/leads/new" className="btn-primary">
                New lead
              </Link>
            }
          />
        ) : (
          <>
            <table className="w-full">
              <caption className="sr-only">List of leads</caption>
              <thead className="border-b bg-muted/50">
                <tr>
                  <th scope="col" className="th">
                    Name
                  </th>
                  <th scope="col" className="th">
                    Company
                  </th>
                  <th scope="col" className="th">
                    Status
                  </th>
                  <th scope="col" className="th">
                    Source
                  </th>
                  <th scope="col" className="th">
                    Owner
                  </th>
                  <th scope="col" className="th">
                    Created
                  </th>
                  <th scope="col" className="th">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {result.rows.map((lead) => (
                  <tr key={lead.id} className="hover:bg-muted/40">
                    <td className="td">
                      <Link href={`/leads/${lead.id}`} className="font-medium hover:underline">
                        {lead.firstName} {lead.lastName ?? ''}
                      </Link>
                      <div className="text-xs text-muted-foreground">{lead.email ?? '—'}</div>
                    </td>
                    <td className="td">{lead.companyName ?? '—'}</td>
                    <td className="td">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="td">{SOURCE_LABELS[lead.source] ?? lead.source}</td>
                    <td className="td">{lead.ownerName ?? '—'}</td>
                    <td className="td text-muted-foreground">{formatDate(lead.createdAt)}</td>
                    <td className="td text-right">
                      <div className="flex items-center justify-end gap-3">
                        <Link href={`/leads/${lead.id}/edit`} className="text-sm text-primary hover:underline">
                          Edit
                        </Link>
                        {canDelete && (
                          <DeleteButton action={deleteLeadAction} id={lead.id} confirm={`Delete lead ${lead.firstName}?`} />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              total={result.total}
              pageSize={result.pageSize}
              basePath="/leads"
              query={{ search: sp.search, status: sp.status, source: sp.source }}
            />
          </>
        )}
      </div>
    </div>
  )
}
