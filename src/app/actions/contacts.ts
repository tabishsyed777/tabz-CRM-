'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { all, get, run } from '@/lib/db'
import { newId, nowIso } from '@/lib/crypto'
import { assertRecordAccess, audit, HttpError, requireUser } from '@/lib/guard'
import { resolveCompany } from '@/lib/leads'
import { hasPermission } from '@/lib/permissions'
import { contactCreateSchema, contactUpdateSchema } from '@/lib/validation'
import type { FormState } from './leads'

export type ContactRow = {
  id: string
  firstName: string
  lastName: string | null
  email: string | null
  phone: string | null
  jobTitle: string | null
  isPrimary: number
  ownerId: string
  companyId: string | null
  leadId: string | null
  notes: string | null
  createdAt: string
  deletedAt: string | null
  ownerName?: string
  companyName?: string | null
}

function tagsFrom(formData: FormData): string[] | undefined {
  const raw = String(formData.get('tags') ?? '').trim()
  if (!raw) return undefined
  return raw.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 20)
}

function parse(formData: FormData) {
  return {
    firstName: String(formData.get('firstName') ?? ''),
    lastName: String(formData.get('lastName') ?? '') || undefined,
    email: String(formData.get('email') ?? '') || undefined,
    phone: String(formData.get('phone') ?? '') || undefined,
    jobTitle: String(formData.get('jobTitle') ?? '') || undefined,
    companyName: String(formData.get('companyName') ?? '') || undefined,
    notes: String(formData.get('notes') ?? '') || undefined,
    tags: tagsFrom(formData),
    isPrimary: formData.get('isPrimary') === 'on',
  }
}

export async function createContactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let id: string
  try {
    const user = await requireUser()
    const parsed = contactCreateSchema.safeParse(parse(formData))
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
    const companyId = resolveCompany(parsed.data.companyId, parsed.data.companyName)
    id = newId()
    const ts = nowIso()
    run(
      `INSERT INTO Contact (id, firstName, lastName, email, phone, jobTitle, isPrimary, notes, tags, ownerId, companyId, createdAt, updatedAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id,
        parsed.data.firstName,
        parsed.data.lastName ?? null,
        parsed.data.email ?? null,
        parsed.data.phone ?? null,
        parsed.data.jobTitle ?? null,
        parsed.data.isPrimary ? 1 : 0,
        parsed.data.notes ?? null,
        parsed.data.tags ? JSON.stringify(parsed.data.tags) : null,
        user.id,
        companyId,
        ts,
        ts,
      ]
    )
    audit(user, 'CREATE', 'Contact', id)
    revalidatePath('/contacts')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect(`/contacts/${id}`)
}

export async function updateContactAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser()
    const id = String(formData.get('id') ?? '')
    const current = get<ContactRow>('SELECT * FROM Contact WHERE id = ?', [id])
    if (!current) return { error: 'Contact not found.' }
    assertRecordAccess(user, current.ownerId, true)
    const parsed = contactUpdateSchema.safeParse(parse(formData))
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }

    const companyId =
      parsed.data.companyName !== undefined ? resolveCompany(undefined, parsed.data.companyName) : current.companyId

    run(
      `UPDATE Contact SET firstName=?, lastName=?, email=?, phone=?, jobTitle=?, isPrimary=?, notes=?, tags=?, companyId=?, updatedAt=? WHERE id=?`,
      [
        parsed.data.firstName ?? current.firstName,
        parsed.data.lastName ?? current.lastName,
        parsed.data.email ?? current.email,
        parsed.data.phone ?? current.phone,
        parsed.data.jobTitle ?? current.jobTitle,
        parsed.data.isPrimary ? 1 : 0,
        parsed.data.notes ?? current.notes,
        parsed.data.tags ? JSON.stringify(parsed.data.tags) : null,
        companyId,
        nowIso(),
        id,
      ]
    )
    audit(user, 'UPDATE', 'Contact', id)
    revalidatePath('/contacts')
    revalidatePath(`/contacts/${id}`)
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect(`/contacts/${String(formData.get('id'))}`)
}

export async function deleteContactAction(id: string): Promise<void> {
  const user = await requireUser()
  const current = get<ContactRow>('SELECT * FROM Contact WHERE id = ?', [id])
  if (!current) throw new HttpError(404, 'Contact not found')
  if (!hasPermission(user.role, 'record:delete')) throw new HttpError(403, 'Your role cannot delete records')
  assertRecordAccess(user, current.ownerId, true)
  run('UPDATE Contact SET deletedAt = ?, updatedAt = ? WHERE id = ?', [nowIso(), nowIso(), id])
  audit(user, 'DELETE', 'Contact', id)
  revalidatePath('/contacts')
  redirect('/contacts')
}
