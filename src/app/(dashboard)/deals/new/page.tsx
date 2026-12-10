import Link from 'next/link'
import { createDealAction } from '@/app/actions/deals'
import { DealForm } from '../deal-form'

export const metadata = { title: 'New deal · CRM' }

export default function NewDealPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/deals" className="text-sm text-muted-foreground hover:underline">
          ← Back to pipeline
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">New deal</h1>
      </div>
      <div className="card p-6">
        <DealForm action={createDealAction} submitLabel="Create deal" />
      </div>
    </div>
  )
}
