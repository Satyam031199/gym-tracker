'use server'

import { revalidatePath } from 'next/cache'
import { currentUserId } from '../../lib/auth/server'
import { addSet, deleteSet } from '../../features/log/sets'
import { detectImage, MAX_PHOTO_BYTES, parseSetInput } from '../../features/log/validate'

export type LogState = { error?: string; ok?: boolean }

// Server actions can be called directly by POST, so each one checks the session itself.
export async function logSet(_prev: LogState, form: FormData): Promise<LogState> {
  const userId = await currentUserId()
  if (!userId) return { error: 'Your session has ended. Sign in again.' }
  const input = parseSetInput(form)
  if ('error' in input) return input

  const file = form.get('photo')
  let photo
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_PHOTO_BYTES) return { error: 'Photos must be 4 MB or smaller.' }
    const bytes = new Uint8Array(await file.arrayBuffer())
    const type = detectImage(bytes)
    if (!type) return { error: 'Photos must be JPEG, PNG or WebP.' }
    photo = { bytes, type }
  }

  try {
    await addSet(userId, input, photo)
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
