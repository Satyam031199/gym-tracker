/** Pure input checks for the workout log, shared by the server action and the tests. */

export type SetInput = { exercise: string; weightKg: number; reps: number }
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024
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

export type ImageType = { mime: 'image/jpeg' | 'image/png' | 'image/webp'; ext: 'jpg' | 'png' | 'webp' }

/** Identifies the image from its first bytes. The browser's file name and type are not trusted. */
export function detectImage(bytes: Uint8Array): ImageType | null {
  const at = (i: number, ...v: number[]) => v.every((b, j) => bytes[i + j] === b)
  if (at(0, 0xff, 0xd8, 0xff)) return { mime: 'image/jpeg', ext: 'jpg' }
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { mime: 'image/png', ext: 'png' }
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { mime: 'image/webp', ext: 'webp' }
  return null
}
