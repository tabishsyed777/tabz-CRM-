'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { all, get, run } from '@/lib/db'
import { newId, nowIso } from '@/lib/crypto'
import { assertRecordAccess, audit, HttpError, requireUser, visibleOwnerIds } from '@/lib/guard'
import type { ActorLike } from '@/lib/permissions'
import { taskCreateSchema, taskUpdateSchema } from '@/lib/validation'
import type { FormState } from './leads'

export type TaskRow = {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  dueDate: string | null
  assigneeId: string
  creatorId: string
  leadId: string | null
  contactId: string | null
  dealId: string | null
  completedAt: string | null
  createdAt: string
  assigneeName?: string
  leadName?: string | null
}

export async function createTaskAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser()
    const parsed = taskCreateSchema.safeParse({
      title: String(formData.get('title') ?? ''),
      description: String(formData.get('description') ?? '') || undefined,
      priority: String(formData.get('priority') ?? 'MEDIUM'),
      dueDate: String(formData.get('dueDate') ?? '') || undefined,
      leadId: String(formData.get('leadId') ?? '') || undefined,
      contactId: String(formData.get('contactId') ?? '') || undefined,
      dealId: String(formData.get('dealId') ?? '') || undefined,
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }

    const due = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null
    const ts = nowIso()
    run(
      `INSERT INTO Task (id, title, description, status, priority, dueDate, assigneeId, creatorId, leadId, contactId, dealId, createdAt, updatedAt)
       VALUES (?,?,?,'PENDING',?,?,?,?,?,?,?,?,?)`,
      [
        newId(),
        parsed.data.title,
        parsed.data.description ?? null,
        parsed.data.priority,
        due ? due.toISOString() : null,
        user.id,
        user.id,
        parsed.data.leadId ?? null,
        parsed.data.contactId ?? null,
        parsed.data.dealId ?? null,
        ts,
        ts,
      ]
    )
    audit(user, 'CREATE', 'Task', null)
    revalidatePath('/tasks')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect('/tasks')
}

export async function updateTaskAction(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser()
    const id = String(formData.get('id') ?? '')
    const current = get<TaskRow>('SELECT * FROM Task WHERE id = ?', [id])
    if (!current) return { error: 'Task not found.' }
    assertRecordAccess(user, current.assigneeId, true)
    const parsed = taskUpdateSchema.safeParse({
      title: String(formData.get('title') ?? ''),
      description: String(formData.get('description') ?? '') || undefined,
      priority: String(formData.get('priority') ?? current.priority),
      dueDate: String(formData.get('dueDate') ?? '') || undefined,
    })
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
    const due = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null
    run('UPDATE Task SET title=?, description=?, priority=?, dueDate=?, updatedAt=? WHERE id=?', [
      parsed.data.title ?? current.title,
      parsed.data.description ?? current.description,
      parsed.data.priority ?? current.priority,
      due ? due.toISOString() : current.dueDate,
      nowIso(),
      id,
    ])
    audit(user, 'UPDATE', 'Task', id)
    revalidatePath('/tasks')
  } catch (err) {
    if (err instanceof HttpError) return { error: err.message }
    throw err
  }
  redirect('/tasks')
}

export async function cycleTaskStatusAction(formData: FormData): Promise<void> {
  const user = await requireUser()
  const id = String(formData.get('id') ?? '')
  const task = get<TaskRow>('SELECT * FROM Task WHERE id = ?', [id])
  if (!task) throw new HttpError(404, 'Task not found')
  assertRecordAccess(user, task.assigneeId, true)
  const next = task.status === 'PENDING' ? 'IN_PROGRESS' : task.status === 'IN_PROGRESS' ? 'DONE' : 'PENDING'
  run('UPDATE Task SET status=?, completedAt=?, updatedAt=? WHERE id=?', [
    next,
    next === 'DONE' ? nowIso() : null,
    nowIso(),
    id,
  ])
  audit(user, 'STATUS', 'Task', id, { from: task.status, to: next })
  revalidatePath('/tasks')
  revalidatePath('/dashboard')
}

export async function deleteTaskAction(id: string): Promise<void> {
  const user = await requireUser()
  const task = get<TaskRow>('SELECT * FROM Task WHERE id = ?', [id])
  if (!task) throw new HttpError(404, 'Task not found')
  assertRecordAccess(user, task.assigneeId, true)
  run('DELETE FROM Task WHERE id = ?', [id])
  audit(user, 'DELETE', 'Task', id)
  revalidatePath('/tasks')
  redirect('/tasks')
}
