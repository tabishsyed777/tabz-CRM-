import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { isHidden } from '@/lib/guard'
import { getLead } from '@/lib/leads'
import { updateLeadAction } from '@/app/actions/leads'
import { LeadForm } from '../../lead-form'

export const dynamic = 'force-dynamic'

export default async function EditLeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const lead = getLead(id)
  if (!lead || isHidden(user, lead.ownerId)) notFound()

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href={`/leads/${lead.id}`} className="text-sm text-muted-foreground hover:underline">
          ← Back to lead
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Edit lead</h1>
      </div>
      <div className="card p-6">
        <LeadForm action={updateLeadAction} defaults={lead} submitLabel="Save changes" />
      </div>
    </div>
  )
}
