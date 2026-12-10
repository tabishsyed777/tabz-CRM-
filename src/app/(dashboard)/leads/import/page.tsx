import Link from 'next/link'
import { getSessionUser } from '@/lib/session'
import { hasPermission } from '@/lib/permissions'
import { ImportForm } from './import-form'

export const metadata = { title: 'Import leads · CRM' }
export const dynamic = 'force-dynamic'

export default async function ImportLeadsPage() {
  const user = await getSessionUser()
  if (!user) return null
  const allowed = hasPermission(user.role, 'import')

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/leads" className="text-sm text-muted-foreground hover:underline">
          ← Back to leads
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Import leads from CSV</h1>
        <p className="text-sm text-muted-foreground">
          The first row must be a header. Recognised columns: firstName (required), lastName, email, phone, jobTitle,
          companyName, status, source, notes.
        </p>
      </div>
      <div className="card p-6">
        {allowed ? (
          <ImportForm />
        ) : (
          <p className="text-sm text-muted-foreground">Your role does not have permission to import records.</p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Rows with an email that already exists in a visible lead are skipped and reported as duplicates.
      </p>
    </div>
  )
}
