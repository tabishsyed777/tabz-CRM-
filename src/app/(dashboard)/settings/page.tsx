import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/session'
import { hasPermission } from '@/lib/permissions'
import { listUsers } from '@/lib/queries'
import { ROLE_LABELS } from '@/lib/utils'
import { Badge } from '@/components/ui'
import { ProfileForm, UserForm, UserRowForm } from './settings-forms'
import { updateProfileAction, createUserAction } from '@/app/actions/admin'

export const metadata = { title: 'Settings · CRM' }
export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const user = await getSessionUser()
  if (!user) redirect('/login')
  const isAdmin = hasPermission(user.role, 'user:manage')
  const users = isAdmin ? listUsers() : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          {isAdmin ? 'Manage your profile and your team.' : 'Manage your profile.'}
        </p>
      </div>

      <section className="card p-6" aria-labelledby="profile">
        <h2 id="profile" className="mb-4 text-sm font-semibold">
          Your profile
        </h2>
        <ProfileForm action={updateProfileAction} name={user.name} email={user.email} role={user.role} />
      </section>

      {isAdmin && (
        <>
          <section className="card p-6" aria-labelledby="add-user">
            <h2 id="add-user" className="mb-1 text-sm font-semibold">
              Add a team member
            </h2>
            <p className="mb-4 text-xs text-muted-foreground">
              Passwords are set directly here because no email service is configured. Share the password with the
              person out-of-band and ask them to change it in their profile.
            </p>
            <UserForm action={createUserAction} managers={users.map((u) => ({ id: u.id, name: u.name }))} />
          </section>

          <section className="card" aria-labelledby="team">
            <h2 id="team" className="border-b px-4 py-3 text-sm font-semibold">
              Team
            </h2>
            <div className="divide-y">
              {users.map((u) => (
                <div key={u.id} className="p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <p className="font-medium">{u.name}</p>
                    <Badge tone="muted">{ROLE_LABELS[u.role] ?? u.role}</Badge>
                    {!u.isActive && <Badge tone="danger">inactive</Badge>}
                    <span className="text-xs text-muted-foreground">{u.email}</span>
                  </div>
                  <UserRowForm
                    id={u.id}
                    name={u.name}
                    role={u.role}
                    isActive={Boolean(u.isActive)}
                    self={u.id === user.id}
                  />
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="card p-6" aria-labelledby="integrations">
        <h2 id="integrations" className="mb-2 text-sm font-semibold">
          Integrations
        </h2>
        <p className="text-sm text-muted-foreground">
          Meta Ads lead capture and AI features are <strong>not implemented</strong> in this rebuild. The database
          models exist for Meta lead data and consent, but no webhook, CAPI send-back or AI provider is wired up. No
          API keys are configured and nothing is sent to third parties.
        </p>
      </section>
    </div>
  )
}
