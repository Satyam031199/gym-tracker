import { DAY, formatMonth, mondayOf, toIso, toTime } from '../../lib/dates'

/** One logged set, by the UK date it was logged on (YYYY-MM-DD). */
export type LoggedSet = { date: string; exercise: string; weightKg: number; reps: number }

export type ActivityDay = { date: string; sets: number; future: boolean }

/** About a year: 53 columns always cover the 365 days up to today. */
export const ACTIVITY_WEEKS = 53

/** Sets in a day at or above which each shade starts. Level 0 is a rest day. */
export const LEVEL_STARTS = [1, 4, 8, 13] as const

export function activityLevel(sets: number): 0 | 1 | 2 | 3 | 4 {
  return LEVEL_STARTS.filter((start) => sets >= start).length as 0 | 1 | 2 | 3 | 4
}

/**
 * One inner array per week, Monday first, ending with the week that holds `today`.
 * Days after today are marked future, so the grid keeps its shape without showing them as rest days.
 */
export function activityWeeks(today: string, sets: LoggedSet[], weekCount = ACTIVITY_WEEKS): ActivityDay[][] {
  const perDay = new Map<string, number>()
  for (const s of sets) perDay.set(s.date, (perDay.get(s.date) ?? 0) + 1)
  const start = toTime(activityStart(today, weekCount))
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = toIso(start + (week * 7 + day) * DAY)
      return { date, sets: perDay.get(date) ?? 0, future: date > today }
    }),
  )
}

/**
 * The month name above each week column, '' where there is none: the first week that starts in a month.
 * The first column is usually the tail of a month, so it is only named if the next name is at least 4 columns on.
 */
export function monthLabels(weeks: ActivityDay[][]): string[] {
  const names = weeks.map((week) => formatMonth(week[0].date))
  return names.map((name, i) => {
    const show = i === 0 ? names.slice(1, 4).every((next) => next === name) : name !== names[i - 1]
    return show ? name : ''
  })
}

/** The days with at least one set, in date order. */
export const trainedDays = (sets: LoggedSet[]) => [...new Set(sets.map((s) => s.date))].sort()

export type ProgressPoint = { date: string; topKg: number; reps: number }
export type ExerciseProgress = { name: string; points: ProgressPoint[] }

/**
 * The heaviest set of each week (Monday to Sunday), per exercise, dated by the day it was lifted.
 * Weekly, because lighter days in the same week would otherwise make the line zig-zag.
 * Names match whatever their case or spacing, and each exercise shows the spelling used most recently.
 * Exercises trained in the most weeks come first.
 */
export function exerciseProgress(sets: LoggedSet[]): ExerciseProgress[] {
  const byKey = new Map<string, { name: string; latest: string; weeks: Map<string, ProgressPoint> }>()
  for (const s of sets) {
    const name = s.exercise.trim().replace(/\s+/g, ' ')
    const key = name.toLowerCase()
    const entry = byKey.get(key) ?? { name, latest: s.date, weeks: new Map() }
    if (s.date >= entry.latest) Object.assign(entry, { name, latest: s.date })
    const week = mondayOf(s.date)
    const best = entry.weeks.get(week)
    if (!best || s.weightKg > best.topKg || (s.weightKg === best.topKg && (s.reps > best.reps || (s.reps === best.reps && s.date > best.date)))) {
      entry.weeks.set(week, { date: s.date, topKg: s.weightKg, reps: s.reps })
    }
    byKey.set(key, entry)
  }
  return [...byKey.values()]
    .map(({ name, weeks }) => ({ name, points: [...weeks.values()].sort((a, b) => a.date.localeCompare(b.date)) }))
    .sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name))
}

/** The first day shown in the activity calendar, a Monday about a year before `today`. */
export const activityStart = (today: string, weekCount = ACTIVITY_WEEKS) => toIso(toTime(mondayOf(today)) - (weekCount - 1) * 7 * DAY)

/** Points from `from` to `to`, both included. Either end may be left open. */
export const pointsBetween = (points: ProgressPoint[], from?: string, to?: string) =>
  points.filter((p) => (!from || p.date >= from) && (!to || p.date <= to))

export type DayExercise = { name: string; sets: { weightKg: number; reps: number }[] }

/** A day's sets grouped by exercise, in the order they were logged. Names match as in exerciseProgress. */
export function dayDetail(sets: LoggedSet[], date: string): DayExercise[] {
  const byKey = new Map<string, DayExercise>()
  for (const s of sets) {
    if (s.date !== date) continue
    const name = s.exercise.trim().replace(/\s+/g, ' ')
    const entry = byKey.get(name.toLowerCase()) ?? { name, sets: [] }
    entry.sets.push({ weightKg: s.weightKg, reps: s.reps })
    byKey.set(name.toLowerCase(), entry)
  }
  return [...byKey.values()]
}

/** The key exercise names are matched by: case and spacing ignored, as in exerciseProgress. */
export const exerciseKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

export type LastTime = { date: string; weightKg: number; reps: number }

/**
 * For each exercise, keyed by exerciseKey, the best set of the most recent day it was trained:
 * the heaviest, then the most reps. The best rather than the last, because the last is often a lighter back-off set.
 */
export function lastTimes(sets: LoggedSet[]): Record<string, LastTime> {
  const result: Record<string, LastTime> = {}
  for (const s of sets) {
    const key = exerciseKey(s.exercise)
    const best = result[key]
    if (!best || s.date > best.date || (s.date === best.date && (s.weightKg > best.weightKg || (s.weightKg === best.weightKg && s.reps > best.reps)))) {
      result[key] = { date: s.date, weightKg: s.weightKg, reps: s.reps }
    }
  }
  return result
}

export type VolumeWeek = { week: string; volumeKg: number; sets: number }

/** Weeks shown in the weekly volume chart, this week included. */
export const VOLUME_WEEKS = 12

/**
 * Weight × reps added up for each week (Monday to Sunday), ending with the week that holds `today`.
 * Weeks with nothing logged are kept at zero, so rest and deload weeks show as gaps,
 * but the chart starts no earlier than the first week anything was logged.
 */
export function weeklyVolume(sets: LoggedSet[], today: string, weekCount = VOLUME_WEEKS): VolumeWeek[] {
  if (sets.length === 0) return []
  const thisWeek = toTime(mondayOf(today))
  const firstLogged = toTime(mondayOf(sets.reduce((min, s) => (s.date < min ? s.date : min), sets[0].date)))
  const start = Math.max(thisWeek - (weekCount - 1) * 7 * DAY, firstLogged)
  const weeks = new Map<string, VolumeWeek>()
  for (let t = start; t <= thisWeek; t += 7 * DAY) weeks.set(toIso(t), { week: toIso(t), volumeKg: 0, sets: 0 })
  for (const s of sets) {
    const entry = weeks.get(mondayOf(s.date))
    if (!entry || s.date > today) continue
    entry.volumeKg += s.weightKg * s.reps
    entry.sets += 1
  }
  return [...weeks.values()].map((w) => ({ ...w, volumeKg: Math.round(w.volumeKg) }))
}
