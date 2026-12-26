import { db } from '../../lib/db'
import { exerciseKey } from '../log/history'
import { isMuscle, type MuscleTag, type UserTags } from './catalogue'

/**
 * Data access for the muscles each user has tagged their exercises with.
 * Every function takes the user id from a verified session and every query filters on it.
 */
export async function listTags(userId: string): Promise<UserTags> {
  const { rows } = await db().query<{ exercise_key: string; primary_muscles: string[]; secondary_muscles: string[] }>(
    'select exercise_key, primary_muscles, secondary_muscles from exercise_muscle where user_id = $1',
    [userId],
  )
  // Filtered again on the way out, so a muscle renamed in the app later can't break the page.
  return Object.fromEntries(rows.map((r) => [r.exercise_key, { primary: r.primary_muscles.filter(isMuscle), secondary: r.secondary_muscles.filter(isMuscle) }]))
}

/** Saves or replaces the user's tag for an exercise name. */
export async function saveTag(userId: string, exercise: string, tag: MuscleTag): Promise<void> {
  const key = exerciseKey(exercise)
  if (!key || key.length > 80 || !tag.primary.length || ![...tag.primary, ...tag.secondary].every(isMuscle)) throw new Error('Invalid muscle tag')
  await db().query(
    `insert into exercise_muscle (user_id, exercise_key, primary_muscles, secondary_muscles) values ($1, $2, $3, $4)
     on conflict (user_id, exercise_key) do update set primary_muscles = excluded.primary_muscles, secondary_muscles = excluded.secondary_muscles, updated_at = now()`,
    [userId, key, tag.primary, tag.secondary],
  )
}
