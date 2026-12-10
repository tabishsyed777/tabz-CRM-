import Link from 'next/link'
import { getSessionUser } from '@/lib/session'
import { visibleOwnerIds } from '@/lib/guard'
import { moveDealAction } from '@/app/actions/deals'
import { listDeals } from '@/lib/queries'
import { DEAL_STAGES } from '@/lib/validation'
import { STAGE_LABELS, formatCurrency, formatDate } from '@/lib/utils'
import { EmptyState } from '@/components/ui'
import { SubmitButton } from '@/components/client'

export const metadata = { title: 'Pipeline · CRM' }
export const dynamic = 'force-dynamic'

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const user = await getSessionUser()
  if (!user) return null
  const sp = await searchParams
  const showClosed = sp.closed === '1'
  const deals = listDeals(visibleOwnerIds(user))

  const visibleStages = showClosed
    ? [...DEAL_STAGES]
    : DEAL_STAGES.filter((s) => s !== 'WON' && s !== 'LOST')

  const columns = visibleStages.map((stage) => ({
    stage,
    deals: deals.filter((d) => d.stage === stage),
  }))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Pipeline</h1>
          <p className="text-sm text-muted-foreground">{deals.length} deal(s) visible to you</p>
        </div>
        <div className="flex gap-2">
          <Link href={showClosed ? '/deals' : '/deals?closed=1'} className="btn-secondary">
            {showClosed ? 'Hide won/lost' : 'Show won/lost'}
          </Link>
          <Link href="/deals/new" className="btn-primary">
            New deal
          </Link>
        </div>
      </div>

      {deals.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No deals yet"
            description="Create a deal to start moving it through your pipeline."
            action={
              <Link href="/deals/new" className="btn-primary">
                New deal
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 overflow-x-auto md:grid-cols-2 xl:grid-flow-col xl:auto-cols-[minmax(260px,1fr)]">
          {columns.map((col) => {
            const total = col.deals.reduce((sum, d) => sum + d.value, 0)
            return (
              <section key={col.stage} className="card flex min-w-[260px] flex-col" aria-labelledby={`stage-${col.stage}`}>
                <div className="flex items-center justify-between border-b px-3 py-2">
                  <h2 id={`stage-${col.stage}`} className="text-sm font-semibold">
                    {STAGE_LABELS[col.stage]}{' '}
                    <span className="ml-1 rounded-full bg-muted px-1.5 text-xs text-muted-foreground">
                      {col.deals.length}
                    </span>
                  </h2>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatCurrency(total)}</span>
                </div>
                <div className="flex-1 space-y-2 p-2">
                  {col.deals.length === 0 ? (
                    <p className="px-2 py-4 text-xs text-muted-foreground">Empty</p>
                  ) : (
                    col.deals.map((d) => (
                      <article key={d.id} className="rounded-md border bg-background p-3 shadow-sm">
                        <Link href={`/deals/${d.id}`} className="block truncate text-sm font-medium hover:underline">
                          {d.title}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">{d.companyName ?? 'No company'}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-sm font-semibold tabular-nums">{formatCurrency(d.value)}</span>
                          <span className="text-xs text-muted-foreground">{formatDate(d.expectedCloseDate)}</span>
                        </div>
                        {/* Accessible alternative to drag-and-drop: stage buttons. */}
                        <div className="mt-2 flex flex-wrap gap-1">
                          {DEAL_STAGES.filter((s) => s !== d.stage).map((s) => (
                            <form key={s} action={moveDealAction}>
                              <input type="hidden" name="id" value={d.id} />
                              <input type="hidden" name="stage" value={s} />
                              <SubmitButton
                                className="rounded border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent"
                                pendingLabel="…"
                              >
                                → {STAGE_LABELS[s]}
                              </SubmitButton>
                            </form>
                          ))}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Tip: use the stage buttons on each card to move a deal. (Drag-and-drop from the original spec is not
        implemented — see REBUILD_REPORT.md.)
      </p>
    </div>
  )
}
