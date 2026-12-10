import Link from 'next/link'
import { createLeadAction } from '@/app/actions/leads'
import { LeadForm } from '../lead-form'

export const metadata = { title: 'New lead · CRM' }

export default function NewLeadPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/leads" className="text-sm text-muted-foreground hover:underline">
          ← Back to leads
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">New lead</h1>
      </div>
      <div className="card p-6">
        <LeadForm action={createLeadAction} submitLabel="Create lead" />
      </div>
    </div>
  )
}
