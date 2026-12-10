import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { isHidden } from '@/lib/guard'
import { get } from '@/lib/db'
import { updateDealAction } from '@/app/actions/deals'
import { DealForm } from '../../deal-form'

export const dynamic = 'force-dynamic'

export default async function EditDealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const deal = get<{
    id: string
    title: string
    value: number
    stage: string
    lostReason: string | null
    expectedCloseDate: string | null
    ownerId: string
    companyId: string | null
    deletedAt: string | null
  }>('SELECT * FROM Deal WHERE id = ?', [id])
  if (!deal || deal.deletedAt || isHidden(user, deal.ownerId)) notFound()
  const company = deal.companyId
    ? get<{ name: string }>('SELECT name FROM Company WHERE id = ?', [deal.companyId])
    : null

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href={`/deals/${deal.id}`} className="text-sm text-muted-foreground hover:underline">
          ← Back to deal
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Edit deal</h1>
      </div>
      <div className="card p-6">
        <DealForm
          action={updateDealAction}
          defaults={{ ...deal, companyName: company?.name ?? null }}
          submitLabel="Save changes"
        />
      </div>
    </div>
  )
}
