'use server'

import { revalidatePath } from 'next/cache'
import { currentUserId } from '../../lib/auth/server'
import { addSet, deleteSet } from '../../features/log/sets'
import { parseSetInput } from '../../features/log/validate'

export type LogState = { error?: string; ok?: boolean }

// Server actions can be called directly by POST, so each one checks the session itself.
export async function logSet(_prev: LogState, form: FormData): Promise<LogState> {
  const userId = await currentUserId()
  if (!userId) return { error: 'Your session has ended. Sign in again.' }
  const input = parseSetInput(form)
  if ('error' in input) return input

  try {
    await addSet(userId, input)
  } catch (error) {
    console.error('logSet failed', error)
    return { error: 'That set could not be saved. Try again.' }
  }
  revalidatePath('/log')
  return { ok: true }
}

export async function removeSet(form: FormData): Promise<void> {
  const userId = await currentUserId()
  if (!userId) throw new Error('Not signed in')
  await deleteSet(userId, String(form.get('id') ?? ''))
  revalidatePath('/log')
}
