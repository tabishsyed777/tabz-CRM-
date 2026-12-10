import Link from 'next/link'
import { createContactAction } from '@/app/actions/contacts'
import { ContactForm } from '../contact-form'

export const metadata = { title: 'New contact · CRM' }

export default function NewContactPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/contacts" className="text-sm text-muted-foreground hover:underline">
          ← Back to contacts
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">New contact</h1>
      </div>
      <div className="card p-6">
        <ContactForm action={createContactAction} submitLabel="Create contact" />
      </div>
    </div>
  )
}
