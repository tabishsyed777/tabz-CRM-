'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { all, get, run } from '@/lib/db'
import { hashPassword, newId, nowIso } from '@/lib/crypto'
import { audit, HttpError, requireRole, requireUser } from '@/lib/guard'
import { createUserSchema, updateUserSchema } from '@/lib/validation'
import type { FormState } from './leads'

/** Admin-only: invite/create a new team member. */
export async function createUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const admin = await requireRole('ADMIN')
    const parsed = createUserSchema.safeParse({
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      role: String(formData.get('role') ?? 'SALES_REP'),
      managerId: String(formData.get('managerId') ?? '') || undefined,
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }

    const existing = get<{ id: string }>('SELECT id FROM User WHERE lower(email) = lower(?)', [parsed.data.email])
    if (existing) return { error: 'A user with that email already exists.' }

    const id = newId()
    const ts = nowIso()
    run(
      'INSERT INTO User (id, email, passwordHash, name, role, isActive, timezone, currency, managerId, createdAt, updatedAt) VALUES (?,?,?,?,?,1,?,?,?,?,?)',
      [
        id,
        parsed.data.email.toLowerCase(),
        hashPassword(parsed.data.password),
        parsed.data.name,
        parsed.data.role,
        'UTC',
        'USD',
        parsed.data.managerId ?? null,
        ts,
        ts,
      ]
    )
    audit(admin, 'CREATE', 'User', id, { role: parsed.data.role })
    revalidatePath('/settings')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect('/settings')
}

export async function updateUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const admin = await requireRole('ADMIN')
    const id = String(formData.get('id') ?? '')
    const target = get<{ id: string; role: string }>('SELECT id, role FROM User WHERE id = ?', [id])
    if (!target) return { error: 'User not found.' }

    const parsed = updateUserSchema.safeParse({
      name: String(formData.get('name') ?? '') || undefined,
      role: String(formData.get('role') ?? '') || undefined,
      isActive: formData.get('isActive') === 'on',
      password: String(formData.get('password') ?? '') || undefined,
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }

    // Do not let the last admin demote or deactivate themselves.
    if (id === admin.id && (parsed.data.role !== 'ADMIN' || parsed.data.isActive === false)) {
      return { error: 'You cannot remove your own admin access.' }
    }

    run('UPDATE User SET name=?, role=?, isActive=?, updatedAt=? WHERE id=?', [
      parsed.data.name ?? undefined,
      parsed.data.role ?? target.role,
      parsed.data.isActive ? 1 : 0,
      nowIso(),
      id,
    ])
    if (parsed.data.password) {
      run('UPDATE User SET passwordHash=?, updatedAt=? WHERE id=?', [hashPassword(parsed.data.password), nowIso(), id])
    }
    audit(admin, 'UPDATE', 'User', id)
    revalidatePath('/settings')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect('/settings')
}

/** Any signed-in user: update their own name/timezone/currency/password. */
export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser()
    const name = String(formData.get('name') ?? '').trim()
    const timezone = String(formData.get('timezone') ?? 'UTC').trim()
    const currency = String(formData.get('currency') ?? 'USD').trim().toUpperCase()
    const password = String(formData.get('password') ?? '')

    if (name.length < 1) return { error: 'Name is required.' }
    if (currency.length !== 3) return { error: 'Currency must be a 3-letter code.' }
    if (password && password.length < 8) return { error: 'New password must be at least 8 characters.' }

    run('UPDATE User SET name=?, timezone=?, currency=?, updatedAt=? WHERE id=?', [name, timezone, currency, nowIso(), user.id])
    if (password) run('UPDATE User SET passwordHash=? WHERE id=?', [hashPassword(password), user.id])
    audit(user, 'UPDATE', 'User', user.id, { self: true })
    revalidatePath('/settings')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect('/settings')
}
