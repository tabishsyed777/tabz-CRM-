import Link from 'next/link'
import { getSessionUser } from '@/lib/session'
import { visibleOwnerIds } from '@/lib/guard'
import {
  getActivityFeed,
  getLeadSourceBreakdown,
  getOverdueTasks,
  getRecentDeals,
  getStats,
} from '@/lib/dashboard'
import { SOURCE_LABELS, formatCurrency, formatRelative, isOverdue } from '@/lib/utils'
import { EmptyState, StageBadge, StatCard } from '@/components/ui'

export const metadata = { title: 'Dashboard · CRM' }
export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const user = await getSessionUser()
  if (!user) return null
  const owners = visibleOwnerIds(user)
  const stats = getStats(owners)
  const sources = getLeadSourceBreakdown(owners)
  const recent = getRecentDeals(owners)
  const overdue = getOverdueTasks(owners)
  const feed = getActivityFeed(owners)

  const totalSourceLeads = sources.reduce((sum, s) => sum + s.c, 0) || 1

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Welcome back, {user.name.split(' ')[0]}. Here is the current state of your pipeline.
        </p>
      </div>

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open pipeline" value={formatCurrency(stats.pipelineValue)} hint={`${stats.openDeals} open deals`} />
        <StatCard
          label="Won revenue"
          value={formatCurrency(stats.wonValue)}
          hint={`${stats.wonCount} deals won`}
          tone="success"
        />
        <StatCard label="Win rate" value={`${stats.conversionRate}%`} hint={`${stats.lostCount} lost`} />
        <StatCard
          label="Overdue tasks"
          value={stats.overdueTasks}
          hint={`${stats.openTasks} open in total`}
          tone={stats.overdueTasks > 0 ? 'warning' : 'default'}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card" aria-labelledby="recent-deals">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 id="recent-deals" className="text-sm font-semibold">
              Recent deals
            </h2>
            <Link href="/deals" className="text-sm text-primary hover:underline">
              View pipeline
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title="No deals yet" description="Create a deal to start tracking your pipeline." />
          ) : (
            <ul className="divide-y">
              {recent.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <Link href={`/deals/${d.id}`} className="truncate font-medium hover:underline">
                      {d.title}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{d.companyName ?? 'No company'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm tabular-nums">{formatCurrency(d.value)}</span>
                    <StageBadge stage={d.stage} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="overdue-tasks">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 id="overdue-tasks" className="text-sm font-semibold">
              My overdue tasks
            </h2>
            <Link href="/tasks?filter=overdue" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          {overdue.length === 0 ? (
            <EmptyState title="Nothing overdue" description="You are all caught up." />
          ) : (
            <ul className="divide-y">
              {overdue.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="truncate text-sm">{t.title}</span>
                  <span className={`shrink-0 text-xs ${isOverdue(t.dueDate) ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {formatRelative(t.dueDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="lead-sources">
          <div className="border-b px-4 py-3">
            <h2 id="lead-sources" className="text-sm font-semibold">
              Lead sources
            </h2>
          </div>
          <div className="p-4">
            {sources.length === 0 ? (
              <EmptyState title="No leads yet" description="Import or create leads to see this breakdown." />
            ) : (
              <ul className="space-y-3">
                {sources.map((s) => {
                  const pct = Math.round((s.c / totalSourceLeads) * 100)
                  return (
                    <li key={s.source}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span>{SOURCE_LABELS[s.source] ?? s.source}</span>
                        <span className="text-muted-foreground">
                          {s.c} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded bg-muted" role="presentation">
                        <div className="h-full rounded bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="activity-feed">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 id="activity-feed" className="text-sm font-semibold">
              Activity feed
            </h2>
            <Link href="/activities" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
          {feed.length === 0 ? (
            <EmptyState title="No activity yet" description="Actions you take will appear here." />
          ) : (
            <ul className="divide-y">
              {feed.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.userName ?? 'System'}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total leads" value={stats.totalLeads} hint={`${stats.convertedLeads} converted`} />
        <StatCard label="Open tasks" value={stats.openTasks} />
        <StatCard label="Leads converted" value={stats.convertedLeads} />
      </section>
    </div>
  )
}
