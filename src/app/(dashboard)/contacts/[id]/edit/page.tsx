import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { isHidden } from '@/lib/guard'
import { get } from '@/lib/db'
import { updateContactAction } from '@/app/actions/contacts'
import { ContactForm } from '../../contact-form'

export const dynamic = 'force-dynamic'

export default async function EditContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const contact = get<{
    id: string
    firstName: string
    lastName: string | null
    email: string | null
    phone: string | null
    jobTitle: string | null
    notes: string | null
    ownerId: string
    companyId: string | null
    isPrimary: number
    deletedAt: string | null
  }>('SELECT * FROM Contact WHERE id = ?', [id])
  if (!contact || contact.deletedAt || isHidden(user, contact.ownerId)) notFound()
  const company = contact.companyId
    ? get<{ name: string }>('SELECT name FROM Company WHERE id = ?', [contact.companyId])
    : null

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href={`/contacts/${contact.id}`} className="text-sm text-muted-foreground hover:underline">
          ← Back to contact
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Edit contact</h1>
      </div>
      <div className="card p-6">
        <ContactForm
          action={updateContactAction}
          defaults={{ ...contact, companyName: company?.name ?? null }}
          submitLabel="Save changes"
        />
      </div>
    </div>
  )
}
