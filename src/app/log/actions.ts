'use server'

import { revalidatePath } from 'next/cache'
import { currentUserId } from '../../lib/auth/server'
import { addSet, deleteSet } from '../../features/log/sets'
import { parseSetInput } from '../../features/log/validate'
import { parseTag } from '../../features/muscles/catalogue'
import { saveTag } from '../../features/muscles/tags'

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
  // Muscles are only sent for a name the app doesn't know yet, and are optional.
  // Saved after the set, so a failure here never loses the set: it just stays off the heatmap until tagged.
  const tag = parseTag(form)
  if (tag) {
    try {
      await saveTag(userId, input.exercise, tag)
    } catch (error) {
      console.error('saving muscles failed', error)
    }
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

export type TagState = { error?: string; ok?: boolean }

/** Tags an exercise already in the log with the muscles it works. */
export async function tagExercise(_prev: TagState, form: FormData): Promise<TagState> {
  const userId = await currentUserId()
  if (!userId) return { error: 'Your session has ended. Sign in again.' }
  const exercise = String(form.get('exercise') ?? '').trim()
  const tag = parseTag(form)
  if (!exercise || exercise.length > 80) return { error: 'That exercise name is not valid.' }
  if (!tag) return { error: 'Pick at least one main muscle.' }
  try {
    await saveTag(userId, exercise, tag)
  } catch (error) {
    console.error('tagExercise failed', error)
    return { error: 'Those muscles could not be saved. Try again.' }
  }
  revalidatePath('/log')
  return { ok: true }
}
