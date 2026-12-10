'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireUser, assertRecordAccess, audit, HttpError } from '@/lib/guard'
import { hasPermission } from '@/lib/permissions'
import {
  convertLeadToContact,
  createLead,
  getLead,
  restoreLead,
  scoreLead,
  softDeleteLead,
  updateLead,
} from '@/lib/leads'
import { leadCreateSchema, leadUpdateSchema } from '@/lib/validation'
import { run } from '@/lib/db'
import { nowIso } from '@/lib/crypto'

export type FormState = { error?: string }

function tagsFrom(formData: FormData): string[] | undefined {
  const raw = String(formData.get('tags') ?? '').trim()
  if (!raw) return undefined
  return raw
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 20)
}

export async function createLeadAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let newId: string
  try {
    const user = await requireUser()
    const parsed = leadCreateSchema.safeParse({
      firstName: String(formData.get('firstName') ?? ''),
      lastName: String(formData.get('lastName') ?? '') || undefined,
      email: String(formData.get('email') ?? '') || undefined,
      phone: String(formData.get('phone') ?? '') || undefined,
      jobTitle: String(formData.get('jobTitle') ?? '') || undefined,
      status: String(formData.get('status') ?? 'NEW'),
      source: String(formData.get('source') ?? 'OTHER'),
      companyName: String(formData.get('companyName') ?? '') || undefined,
      notes: String(formData.get('notes') ?? '') || undefined,
      tags: tagsFrom(formData),
    })
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
    }
    // Only admins/managers may assign a lead to somebody else; the form does
    // not expose it, so the creator is always the owner.
    const lead = createLead(parsed.data, user.id, user.id)
    audit(user, 'CREATE', 'Lead', lead.id)
    newId = lead.id
    revalidatePath('/leads')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect(`/leads/${newId}`)
}

export async function updateLeadAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser()
    const id = String(formData.get('id') ?? '')
    const current = getLead(id)
    if (!current) return { error: 'Lead not found.' }
    assertRecordAccess(user, current.ownerId, true)

    const parsed = leadUpdateSchema.safeParse({
      firstName: String(formData.get('firstName') ?? ''),
      lastName: String(formData.get('lastName') ?? '') || undefined,
      email: String(formData.get('email') ?? '') || undefined,
      phone: String(formData.get('phone') ?? '') || undefined,
      jobTitle: String(formData.get('jobTitle') ?? '') || undefined,
      status: String(formData.get('status') ?? 'NEW'),
      source: String(formData.get('source') ?? 'OTHER'),
      companyName: String(formData.get('companyName') ?? '') || undefined,
      notes: String(formData.get('notes') ?? '') || undefined,
      tags: tagsFrom(formData),
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }

    updateLead(id, parsed.data, user.id)
    audit(user, 'UPDATE', 'Lead', id)
    revalidatePath('/leads')
    revalidatePath(`/leads/${id}`)
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect(`/leads/${String(formData.get('id'))}`)
}

export async function rescoreLeadAction(formData: FormData): Promise<void> {
  const user = await requireUser()
  const id = String(formData.get('id') ?? '')
  const lead = getLead(id)
  if (!lead) throw new HttpError(404, 'Lead not found')
  assertRecordAccess(user, lead.ownerId, true)
  const company = lead.companyId
    ? (await import('@/lib/db')).get<{ size: string | null }>('SELECT size FROM Company WHERE id = ?', [lead.companyId])
    : undefined
  const result = scoreLead({
    email: lead.email,
    phone: lead.phone,
    source: lead.source,
    jobTitle: lead.jobTitle,
    companySize: company?.size ?? null,
    notes: lead.notes,
  })
  run('UPDATE Lead SET score = ?, scoreReasons = ?, updatedAt = ? WHERE id = ?', [
    result.score,
    JSON.stringify(result.reasons),
    nowIso(),
    id,
  ])
  audit(user, 'SCORE', 'Lead', id, { score: result.score })
  revalidatePath(`/leads/${id}`)
}

export async function convertLeadAction(formData: FormData): Promise<void> {
  const user = await requireUser()
  const id = String(formData.get('id') ?? '')
  const lead = getLead(id)
  if (!lead) throw new HttpError(404, 'Lead not found')
  assertRecordAccess(user, lead.ownerId, true)
  const { contactId } = convertLeadToContact(id, user.id)
  audit(user, 'CONVERT', 'Lead', id, { contactId })
  revalidatePath('/leads')
  revalidatePath(`/leads/${id}`)
  redirect(`/contacts/${contactId}`)
}

export async function deleteLeadAction(id: string): Promise<void> {
  const user = await requireUser()
  const lead = getLead(id)
  if (!lead) throw new HttpError(404, 'Lead not found')
  // Only admins and managers may delete (blueprint permissions matrix).
  if (!hasPermission(user.role, 'record:delete') && user.role !== 'MANAGER') {
    throw new HttpError(403, 'Your role cannot delete records')
  }
  assertRecordAccess(user, lead.ownerId, true)
  softDeleteLead(id)
  audit(user, 'DELETE', 'Lead', id)
  revalidatePath('/leads')
  redirect('/leads')
}

export async function restoreLeadAction(formData: FormData): Promise<void> {
  const user = await requireUser()
  if (!hasPermission(user.role, 'record:restore')) throw new HttpError(403, 'Only admins can restore records')
  const id = String(formData.get('id') ?? '')
  restoreLead(id)
  audit(user, 'RESTORE', 'Lead', id)
  revalidatePath('/leads')
}
