import { randomUUID } from 'node:crypto'
import { db } from '../../lib/db'
import { storage } from '../../lib/storage'
import { isUuid, type ImageType, type SetInput } from './validate'
import type { LoggedSet } from './history'

/**
 * Data access for logged sets. Every function takes the user id from a verified session,
 * and every query filters on it, so one person can never read or change another's sets.
 */
export type WorkoutSet = SetInput & { id: string; photoKey: string | null; loggedAt: Date }
type Row = { id: string; exercise: string; weight_kg: string; reps: number; photo_key: string | null; logged_at: Date }

const toSet = (r: Row): WorkoutSet => ({ id: r.id, exercise: r.exercise, weightKg: Number(r.weight_kg), reps: r.reps, photoKey: r.photo_key, loggedAt: r.logged_at })

export async function listSets(userId: string, limit = 50): Promise<WorkoutSet[]> {
  const { rows } = await db().query<Row>(
    'select id, exercise, weight_kg, reps, photo_key, logged_at from workout_set where user_id = $1 order by logged_at desc limit $2',
    [userId, limit],
  )
  return rows.map(toSet)
}

export async function addSet(userId: string, input: SetInput, photo?: { bytes: Uint8Array; type: ImageType }): Promise<WorkoutSet> {
  // The key starts with the owner's id, so objects can be traced to an account and removed with it.
  const photoKey = photo ? `users/${userId}/${randomUUID()}.${photo.type.ext}` : null
  if (photo && photoKey) await storage().upload(photoKey, photo.bytes, { contentType: photo.type.mime })
  try {
    const { rows } = await db().query<Row>(
      'insert into workout_set (user_id, exercise, weight_kg, reps, photo_key) values ($1, $2, $3, $4, $5) returning id, exercise, weight_kg, reps, photo_key, logged_at',
      [userId, input.exercise, input.weightKg, input.reps, photoKey],
    )
    return toSet(rows[0])
  } catch (error) {
    if (photoKey) await storage().delete(photoKey).catch(() => {})
    throw error
  }
}

/** Deletes the set and its photo. Returns false if the set does not exist or belongs to someone else. */
export async function deleteSet(userId: string, id: string): Promise<boolean> {
  if (!isUuid(id)) return false
  const { rows } = await db().query<{ photo_key: string | null }>('delete from workout_set where id = $1 and user_id = $2 returning photo_key', [id, userId])
  if (!rows.length) return false
  if (rows[0].photo_key) await storage().delete(rows[0].photo_key)
  return true
}

/** A short-lived link to a private photo. Only call it for a set already loaded for the signed-in user. */
export const photoUrl = (key: string) => storage().url(key, { expiresIn: 600 })

/**
 * Every set from the last ACTIVITY_WEEKS weeks, for the dashboard, dated by the UK day it was logged on.
 * 371 days covers the oldest column of the activity grid, whatever day of the week today is.
 */
export async function listHistory(userId: string): Promise<LoggedSet[]> {
  const { rows } = await db().query<{ day: string; exercise: string; weight_kg: string; reps: number }>(
    `select to_char(logged_at at time zone 'Europe/London', 'YYYY-MM-DD') as day, exercise, weight_kg, reps
     from workout_set where user_id = $1 and logged_at >= now() - interval '371 days' order by logged_at`,
    [userId],
  )
  return rows.map((r) => ({ date: r.day, exercise: r.exercise, weightKg: Number(r.weight_kg), reps: r.reps }))
}
