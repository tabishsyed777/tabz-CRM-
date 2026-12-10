import { getSessionUser } from '@/lib/session'
import { visibleOwnerIds } from '@/lib/guard'
import { getLeadSourceBreakdown, getPipelineByStage, getStats, getTeamPerformance } from '@/lib/dashboard'
import { DEAL_STAGES } from '@/lib/validation'
import { SOURCE_LABELS, STAGE_LABELS, formatCurrency } from '@/lib/utils'
import { StatCard } from '@/components/ui'

export const metadata = { title: 'Reports · CRM' }
export const dynamic = 'force-dynamic'

export default async function ReportsPage() {
  const user = await getSessionUser()
  if (!user) return null
  const owners = visibleOwnerIds(user)
  const stats = getStats(owners)
  const byStage = getPipelineByStage(owners)
  const sources = getLeadSourceBreakdown(owners)
  const team = getTeamPerformance(owners)

  const stageMap = new Map(byStage.map((s) => [s.stage, s]))
  const maxStageCount = Math.max(1, ...byStage.map((s) => s.c))
  // Conversion funnel: how many deals reached each stage historically.
  const funnel = DEAL_STAGES.map((stage) => {
    const row = stageMap.get(stage)
    return { stage, count: row?.c ?? 0, value: row?.total ?? 0 }
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground">Totals are computed from live records in the database.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pipeline value" value={formatCurrency(stats.pipelineValue)} />
        <StatCard label="Won revenue" value={formatCurrency(stats.wonValue)} />
        <StatCard label="Win rate" value={`${stats.conversionRate}%`} />
        <StatCard label="Total leads" value={stats.totalLeads} hint={`${stats.convertedLeads} converted`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card" aria-labelledby="funnel">
          <h2 id="funnel" className="border-b px-4 py-3 text-sm font-semibold">
            Deals by stage
          </h2>
          <div className="p-4">
            {byStage.length === 0 ? (
              <p className="text-sm text-muted-foreground">No deals yet.</p>
            ) : (
              <ul className="space-y-3">
                {funnel.map((f) => (
                  <li key={f.stage}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span>{STAGE_LABELS[f.stage]}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {f.count} · {formatCurrency(f.value)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded bg-muted">
                      <div
                        className="h-full rounded bg-primary"
                        style={{ width: `${Math.round((f.count / maxStageCount) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="sources">
          <h2 id="sources" className="border-b px-4 py-3 text-sm font-semibold">
            Leads by source
          </h2>
          <div className="p-4">
            {sources.length === 0 ? (
              <p className="text-sm text-muted-foreground">No leads yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th scope="col" className="th px-0">
                      Source
                    </th>
                    <th scope="col" className="th px-0 text-right">
                      Leads
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sources.map((s) => (
                    <tr key={s.source} className="border-b last:border-0">
                      <td className="td px-0">{SOURCE_LABELS[s.source] ?? s.source}</td>
                      <td className="td px-0 text-right tabular-nums">{s.c}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="team">
        <h2 id="team" className="border-b px-4 py-3 text-sm font-semibold">
          Team performance
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <caption className="sr-only">Team performance by user</caption>
            <thead className="border-b bg-muted/50">
              <tr>
                <th scope="col" className="th">
                  Person
                </th>
                <th scope="col" className="th">
                  Role
                </th>
                <th scope="col" className="th text-right">
                  Leads
                </th>
                <th scope="col" className="th text-right">
                  Won
                </th>
                <th scope="col" className="th text-right">
                  Won value
                </th>
                <th scope="col" className="th text-right">
                  Open pipeline
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {team.map((t) => (
                <tr key={t.id}>
                  <td className="td font-medium">{t.name}</td>
                  <td className="td text-muted-foreground">{t.role.replace(/_/g, ' ').toLowerCase()}</td>
                  <td className="td text-right tabular-nums">{t.leads}</td>
                  <td className="td text-right tabular-nums">{t.won}</td>
                  <td className="td text-right tabular-nums">{formatCurrency(t.wonValue)}</td>
                  <td className="td text-right tabular-nums">{formatCurrency(t.pipeline)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
