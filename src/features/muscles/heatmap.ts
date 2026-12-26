import { DAY, toIso, toTime } from '../../lib/dates'
import { exerciseKey, type LoggedSet } from '../log/history'
import { MUSCLES, type Muscle, type MuscleTag } from './catalogue'

export type HeatWindow = 7 | 30

export type MuscleLoad = {
  /** Sets per muscle in the window: 1 for each set where it is a main muscle, 0.5 where it supports. */
  load: Record<Muscle, number>
  /** Exercises in the window with no tag, most sets first. They add nothing to `load`. */
  untagged: { name: string; sets: number }[]
}

/** Sets in the `days` days ending on `today` (both ends counted as days: 7 means today and the 6 before it). */
export function muscleLoad(sets: LoggedSet[], resolve: (name: string) => MuscleTag | undefined, today: string, days: HeatWindow): MuscleLoad {
  const from = toIso(toTime(today) - (days - 1) * DAY)
  const load = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>
  const untagged = new Map<string, { name: string; sets: number }>()
  for (const s of sets) {
    if (s.date < from || s.date > today) continue
    const tag = resolve(s.exercise)
    if (!tag) {
      const key = exerciseKey(s.exercise)
      const entry = untagged.get(key) ?? { name: s.exercise.trim().replace(/\s+/g, ' '), sets: 0 }
      entry.sets += 1
      untagged.set(key, entry)
      continue
    }
    for (const m of tag.primary) load[m] += 1
    for (const m of tag.secondary) load[m] += 0.5
  }
  return { load, untagged: [...untagged.values()].sort((a, b) => b.sets - a.sets || a.name.localeCompare(b.name)) }
}

/**
 * Weighted sets at or above which each shade starts, per window. Level 0 is untrained.
 * Product choices to tune against real logs, not training advice. 30 days is about four 7-day windows.
 */
export const HEAT_STARTS: Record<HeatWindow, readonly [number, number, number, number]> = {
  7: [0.5, 4, 8, 12],
  30: [0.5, 16, 32, 48],
}

export function heatLevel(sets: number, days: HeatWindow): 0 | 1 | 2 | 3 | 4 {
  return HEAT_STARTS[days].filter((start) => sets >= start).length as 0 | 1 | 2 | 3 | 4
}
