'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { all, get, run, transaction } from '@/lib/db'
import { newId, nowIso } from '@/lib/crypto'
import { assertRecordAccess, audit, HttpError, requireUser } from '@/lib/guard'
import { hasPermission } from '@/lib/permissions'
import { dealCreateSchema, dealUpdateSchema } from '@/lib/validation'
import { STAGE_PROBABILITY } from '@/lib/utils'
import { resolveCompany } from '@/lib/leads'
import type { FormState } from './leads'

export type DealRow = {
  id: string
  title: string
  value: number
  currency: string
  probability: number
  stage: string
  position: number
  lostReason: string | null
  expectedCloseDate: string | null
  actualCloseDate: string | null
  ownerId: string
  companyId: string | null
  leadId: string | null
  contactId: string | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  ownerName?: string
  companyName?: string | null
}

export async function createDealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let id: string
  try {
    const user = await requireUser()
    const parsed = dealCreateSchema.safeParse({
      title: String(formData.get('title') ?? ''),
      value: String(formData.get('value') ?? '0'),
      probability: String(formData.get('probability') ?? '0'),
      stage: String(formData.get('stage') ?? 'NEW'),
      companyId: String(formData.get('companyId') ?? '') || undefined,
      companyName: String(formData.get('companyName') ?? '') || undefined,
      contactId: String(formData.get('contactId') ?? '') || undefined,
      leadId: String(formData.get('leadId') ?? '') || undefined,
      expectedCloseDate: String(formData.get('expectedCloseDate') ?? '') || undefined,
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
    id = newId()
    const ts = nowIso()
    const companyId = resolveCompany(parsed.data.companyId, parsed.data.companyName)
    const probability = parsed.data.stage ? STAGE_PROBABILITY[parsed.data.stage] ?? 0 : 0
    transaction(() => {
      run(
        `INSERT INTO Deal (id, title, value, currency, probability, stage, companyId, contactId, leadId, expectedCloseDate, ownerId, createdAt, updatedAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          id,
          parsed.data.title,
          parsed.data.value,
          'USD',
          probability,
          parsed.data.stage,
          companyId,
          parsed.data.contactId ?? null,
          parsed.data.leadId ?? null,
          parsed.data.expectedCloseDate ?? null,
          user.id,
          ts,
          ts,
        ]
      )
      run('INSERT INTO DealStageChange (id, dealId, fromStage, toStage, changedById, changedAt) VALUES (?,?,?,?,?,?)', [
        newId(),
        id,
        null,
        parsed.data.stage,
        user.id,
        ts,
      ])
    })
    audit(user, 'CREATE', 'Deal', id)
    revalidatePath('/deals')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect(`/deals/${id}`)
}

export async function updateDealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser()
    const id = String(formData.get('id') ?? '')
    const current = get<DealRow>('SELECT * FROM Deal WHERE id = ?', [id])
    if (!current) return { error: 'Deal not found.' }
    assertRecordAccess(user, current.ownerId, true)

    const parsed = dealUpdateSchema.safeParse({
      title: String(formData.get('title') ?? ''),
      value: String(formData.get('value') ?? '0'),
      stage: String(formData.get('stage') ?? current.stage),
      companyName: String(formData.get('companyName') ?? '') || undefined,
      expectedCloseDate: String(formData.get('expectedCloseDate') ?? '') || undefined,
      lostReason: String(formData.get('lostReason') ?? '') || undefined,
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }

    const ts = nowIso()
    const stage = parsed.data.stage ?? current.stage
    const stageChanged = stage !== current.stage
    const companyId = parsed.data.companyName ? resolveCompany(undefined, parsed.data.companyName) : current.companyId

    transaction(() => {
      run(
        `UPDATE Deal SET title=?, value=?, stage=?, probability=?, companyId=?, expectedCloseDate=?, lostReason=?,
           actualCloseDate=?, updatedAt=? WHERE id=?`,
        [
          parsed.data.title ?? current.title,
          parsed.data.value ?? current.value,
          stage,
          STAGE_PROBABILITY[stage] ?? current.probability,
          companyId,
          parsed.data.expectedCloseDate ?? current.expectedCloseDate,
          stage === 'LOST' ? parsed.data.lostReason ?? current.lostReason : current.lostReason,
          stage === 'WON' || stage === 'LOST' ? current.actualCloseDate ?? ts : null,
          ts,
          id,
        ]
      )
      if (stageChanged) {
        run('INSERT INTO DealStageChange (id, dealId, fromStage, toStage, changedById, changedAt) VALUES (?,?,?,?,?,?)', [
          newId(),
          id,
          current.stage,
          stage,
          user.id,
          ts,
        ])
        run('INSERT INTO Activity (id, type, title, userId, dealId, createdAt) VALUES (?,?,?,?,?,?)', [
          newId(),
          'STAGE_CHANGE',
          `Stage changed from ${current.stage} to ${stage}`,
          user.id,
          id,
          ts,
        ])
      }
    })
    audit(user, 'UPDATE', 'Deal', id, { stageChanged })
    revalidatePath('/deals')
    revalidatePath(`/deals/${id}`)
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect(`/deals/${String(formData.get('id'))}`)
}

/** Move a deal to another stage from the pipeline board. */
export async function moveDealAction(formData: FormData): Promise<void> {
  const user = await requireUser()
  const id = String(formData.get('id') ?? '')
  const toStage = String(formData.get('stage') ?? '')
  const current = get<DealRow>('SELECT * FROM Deal WHERE id = ?', [id])
  if (!current) throw new HttpError(404, 'Deal not found')
  assertRecordAccess(user, current.ownerId, true)
  if (!['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'].includes(toStage)) {
    throw new HttpError(400, 'Unknown stage')
  }
  if (toStage === current.stage) return
  const ts = nowIso()
  transaction(() => {
    run('UPDATE Deal SET stage=?, probability=?, updatedAt=?, actualCloseDate=? WHERE id=?', [
      toStage,
      STAGE_PROBABILITY[toStage] ?? 0,
      ts,
      toStage === 'WON' || toStage === 'LOST' ? current.actualCloseDate ?? ts : null,
      id,
    ])
    run('INSERT INTO DealStageChange (id, dealId, fromStage, toStage, changedById, changedAt) VALUES (?,?,?,?,?,?)', [
      newId(),
      id,
      current.stage,
      toStage,
      user.id,
      ts,
    ])
    run('INSERT INTO Activity (id, type, title, userId, dealId, createdAt) VALUES (?,?,?,?,?,?)', [
      newId(),
      'STAGE_CHANGE',
      `Stage changed from ${current.stage} to ${toStage}`,
      user.id,
      id,
      ts,
    ])
  })
  audit(user, 'STAGE_CHANGE', 'Deal', id, { from: current.stage, to: toStage })
  revalidatePath('/deals')
}

export async function deleteDealAction(id: string): Promise<void> {
  const user = await requireUser()
  const current = get<DealRow>('SELECT * FROM Deal WHERE id = ?', [id])
  if (!current) throw new HttpError(404, 'Deal not found')
  if (!hasPermission(user.role, 'record:delete')) throw new HttpError(403, 'Your role cannot delete records')
  assertRecordAccess(user, current.ownerId, true)
  run('UPDATE Deal SET deletedAt=?, updatedAt=? WHERE id=?', [nowIso(), nowIso(), id])
  audit(user, 'DELETE', 'Deal', id)
  revalidatePath('/deals')
  redirect('/deals')
}
