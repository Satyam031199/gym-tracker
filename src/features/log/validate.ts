/** Pure input checks for the workout log, shared by the server action and the tests. */

export type SetInput = { exercise: string; weightKg: number; reps: number }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

export function parseSetInput(form: FormData): SetInput | { error: string } {
  const exercise = String(form.get('exercise') ?? '').trim()
  const weightKg = Number(form.get('weightKg'))
  const reps = Number(form.get('reps'))
  if (!exercise || exercise.length > 80) return { error: 'Enter an exercise name of up to 80 characters.' }
  if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 1000 || Math.round(weightKg * 100) !== weightKg * 100) return { error: 'Enter a weight between 0 and 1000 kg, to two decimal places at most.' }
  if (!Number.isInteger(reps) || reps < 1 || reps > 1000) return { error: 'Enter reps as a whole number between 1 and 1000.' }
  return { exercise, weightKg, reps }
}
