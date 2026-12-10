'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { all, get, run } from '@/lib/db'
import { newId, nowIso } from '@/lib/crypto'
import { audit, HttpError, requireUser, visibleOwnerIds } from '@/lib/guard'
import type { ActorLike } from '@/lib/permissions'
import { activityCreateSchema } from '@/lib/validation'
import type { FormState } from './leads'

export async function createActivityAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let backTo = '/activities'
  try {
    const user = await requireUser()
    const parsed = activityCreateSchema.safeParse({
      type: String(formData.get('type') ?? 'NOTE'),
      title: String(formData.get('title') ?? ''),
      body: String(formData.get('body') ?? '') || undefined,
      leadId: String(formData.get('leadId') ?? '') || undefined,
      contactId: String(formData.get('contactId') ?? '') || undefined,
      dealId: String(formData.get('dealId') ?? '') || undefined,
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }

    const leadId = parsed.data.leadId ?? null
    if (leadId) {
      const lead = get<{ ownerId: string }>('SELECT ownerId FROM Lead WHERE id = ?', [leadId])
      if (!lead) return { error: 'Lead not found.' }
    }

    run(
      `INSERT INTO Activity (id, type, title, body, userId, leadId, contactId, dealId, createdAt)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        newId(),
        parsed.data.type,
        parsed.data.title,
        parsed.data.body ?? null,
        user.id,
        leadId,
        parsed.data.contactId ?? null,
        parsed.data.dealId ?? null,
        nowIso(),
      ]
    )
    audit(user, 'CREATE', 'Activity', null, { type: parsed.data.type })
    revalidatePath('/activities')
    if (leadId) {
      revalidatePath(`/leads/${leadId}`)
      backTo = `/leads/${leadId}`
    }
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect(backTo)
}
