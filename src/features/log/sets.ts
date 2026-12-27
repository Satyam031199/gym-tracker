import { db } from '../../lib/db'
import { isUuid, type SetInput } from './validate'
import type { LoggedSet } from './history'

/**
 * Data access for logged sets. Every function takes the user id from a verified session,
 * and every query filters on it, so one person can never read or change another's sets.
 */
export type WorkoutSet = SetInput & { id: string; loggedAt: Date }
type Row = { id: string; exercise: string; weight_kg: string; reps: number; logged_at: Date }

const toSet = (r: Row): WorkoutSet => ({ id: r.id, exercise: r.exercise, weightKg: Number(r.weight_kg), reps: r.reps, loggedAt: r.logged_at })

export async function listSets(userId: string, limit = 50): Promise<WorkoutSet[]> {
  const { rows } = await db().query<Row>(
    'select id, exercise, weight_kg, reps, logged_at from workout_set where user_id = $1 order by logged_at desc limit $2',
    [userId, limit],
  )
  return rows.map(toSet)
}

export async function addSet(userId: string, input: SetInput): Promise<WorkoutSet> {
  const { rows } = await db().query<Row>(
    'insert into workout_set (user_id, exercise, weight_kg, reps) values ($1, $2, $3, $4) returning id, exercise, weight_kg, reps, logged_at',
    [userId, input.exercise, input.weightKg, input.reps],
  )
  return toSet(rows[0])
}

/** Changes what was lifted, keeping when it was logged. Returns false if the set does not exist or belongs to someone else. */
export async function updateSet(userId: string, id: string, input: SetInput): Promise<boolean> {
  if (!isUuid(id)) return false
  const { rowCount } = await db().query(
    'update workout_set set exercise = $3, weight_kg = $4, reps = $5 where id = $1 and user_id = $2',
    [id, userId, input.exercise, input.weightKg, input.reps],
  )
  return (rowCount ?? 0) > 0
}

/** Deletes the set. Returns false if the set does not exist or belongs to someone else. */
export async function deleteSet(userId: string, id: string): Promise<boolean> {
  if (!isUuid(id)) return false
  const { rowCount } = await db().query('delete from workout_set where id = $1 and user_id = $2', [id, userId])
  return (rowCount ?? 0) > 0
}

/**
 * Every set the user has logged, oldest first, for the dashboard, dated by the UK day it was logged on.
 * All of it, because the progress chart's date range can reach back past the activity calendar's year.
 */
export async function listHistory(userId: string): Promise<LoggedSet[]> {
  const { rows } = await db().query<{ day: string; exercise: string; weight_kg: string; reps: number }>(
    `select to_char(logged_at at time zone 'Europe/London', 'YYYY-MM-DD') as day, exercise, weight_kg, reps
     from workout_set where user_id = $1 order by logged_at`,
    [userId],
  )
  return rows.map((r) => ({ date: r.day, exercise: r.exercise, weightKg: Number(r.weight_kg), reps: r.reps }))
}
