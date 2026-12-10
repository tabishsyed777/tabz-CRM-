import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { isHidden } from '@/lib/guard'
import { all, get } from '@/lib/db'
import { STAGE_LABELS, formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import { StageBadge } from '@/components/ui'
import { deleteDealAction } from '@/app/actions/deals'
import { DeleteButton } from '@/components/client'
import { hasPermission } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

type DealRow = {
  id: string
  title: string
  value: number
  currency: string
  probability: number
  stage: string
  lostReason: string | null
  expectedCloseDate: string | null
  actualCloseDate: string | null
  ownerId: string
  companyId: string | null
  deletedAt: string | null
  createdAt: string
}

export default async function DealDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const deal = get<DealRow>('SELECT * FROM Deal WHERE id = ?', [id])
  if (!deal || deal.deletedAt) notFound()
  if (isHidden(user, deal.ownerId)) notFound()

  const owner = get<{ name: string }>('SELECT name FROM User WHERE id = ?', [deal.ownerId])
  const company = deal.companyId ? get<{ name: string }>('SELECT name FROM Company WHERE id = ?', [deal.companyId]) : null
  const history = all<{ id: string; fromStage: string | null; toStage: string; changedAt: string }>(
    'SELECT id, fromStage, toStage, changedAt FROM DealStageChange WHERE dealId = ? ORDER BY changedAt DESC',
    [id]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/deals" className="text-sm text-muted-foreground hover:underline">
            ← Back to pipeline
          </Link>
          <h1 className="mt-2 text-2xl font-semibold">{deal.title}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <StageBadge stage={deal.stage} />
            <span>· {company?.name ?? 'No company'}</span>
            <span>· Owner {owner?.name ?? '—'}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/deals/${deal.id}/edit`} className="btn-secondary">
            Edit
          </Link>
          {hasPermission(user.role, 'record:delete') && (
            <DeleteButton action={deleteDealAction} id={deal.id} confirm={`Delete deal ${deal.title}?`} />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2" aria-labelledby="deal-details">
          <h2 id="deal-details" className="mb-3 text-sm font-semibold">
            Details
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Value</dt>
              <dd className="text-lg font-semibold tabular-nums">{formatCurrency(deal.value, deal.currency)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Probability</dt>
              <dd className="text-sm">{deal.probability}%</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Expected close</dt>
              <dd className="text-sm">{formatDate(deal.expectedCloseDate)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Actual close</dt>
              <dd className="text-sm">{formatDate(deal.actualCloseDate)}</dd>
            </div>
            {deal.lostReason && (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Lost reason</dt>
                <dd className="text-sm">{deal.lostReason}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="card" aria-labelledby="deal-history">
          <h2 id="deal-history" className="border-b px-4 py-3 text-sm font-semibold">
            Stage history
          </h2>
          {history.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted-foreground">No stage changes recorded.</p>
          ) : (
            <ul className="divide-y">
              {history.map((h) => (
                <li key={h.id} className="px-4 py-3 text-sm">
                  <p>
                    {h.fromStage ? `${STAGE_LABELS[h.fromStage] ?? h.fromStage} → ` : 'Created as '}
                    <span className="font-medium">{STAGE_LABELS[h.toStage] ?? h.toStage}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(h.changedAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
