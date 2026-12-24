// Illustrative sample data for the landing and sign-in pages. It is made up: it does not describe real users.
// Dates are UTC YYYY-MM-DD strings.

export type Week = { start: string; deadliftTopKg: number; volumeKg: number } // start is a Monday, YYYY-MM-DD
export type Improvement = { label: string; before: number; after: number; unit: 'kg' | 'reps' | 'sessions' }

export const weeks: Week[] = [
  { start: '2026-09-28', deadliftTopKg: 150, volumeKg: 25500 },
  { start: '2026-10-05', deadliftTopKg: 152.5, volumeKg: 26700 },
  { start: '2026-10-12', deadliftTopKg: 155, volumeKg: 27900 },
  { start: '2026-10-19', deadliftTopKg: 155, volumeKg: 24400 },
  { start: '2026-10-26', deadliftTopKg: 160, volumeKg: 29400 },
  { start: '2026-11-02', deadliftTopKg: 162.5, volumeKg: 28700 },
  { start: '2026-11-09', deadliftTopKg: 162.5, volumeKg: 30900 },
  { start: '2026-11-16', deadliftTopKg: 167.5, volumeKg: 27600 },
  { start: '2026-11-23', deadliftTopKg: 170, volumeKg: 32200 },
  { start: '2026-11-30', deadliftTopKg: 172.5, volumeKg: 33400 },
  { start: '2026-12-07', deadliftTopKg: 175, volumeKg: 34600 },
  { start: '2026-12-14', deadliftTopKg: 180, volumeKg: 29100 },
]

export const trainingDays: string[] = [
  '2026-09-28', '2026-09-30', '2026-10-02',
  '2026-10-05', '2026-10-07', '2026-10-10',
  '2026-10-12', '2026-10-15', '2026-10-16',
  '2026-10-19', '2026-10-22',
  '2026-10-26', '2026-10-27', '2026-10-29', '2026-10-31',
  '2026-11-02', '2026-11-04', '2026-11-06',
  '2026-11-09', '2026-11-10', '2026-11-13',
  '2026-11-16', '2026-11-19', '2026-11-21',
  '2026-11-23', '2026-11-25', '2026-11-26', '2026-11-28',
  '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-05',
  '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12',
  '2026-12-14', '2026-12-17', '2026-12-19',
]

// Lifts run from the starting point to the latest. Only sessions compares the first four weeks with the last four.
export const improvements: Improvement[] = [
  { label: 'Deadlift', before: 150, after: 180, unit: 'kg' },
  { label: 'Back squat', before: 120, after: 140, unit: 'kg' },
  { label: 'Bench press', before: 87.5, after: 100, unit: 'kg' },
  { label: 'Pull-ups in one set', before: 6, after: 11, unit: 'reps' },
  { label: 'Sessions in four weeks', before: 11, after: 15, unit: 'sessions' },
]

// A sample year of logged sets for the /log dashboard, shown until someone logs their own.
// It is generated from a fixed seed, so it is the same on every load. The last 12 weeks use the
// training days and deadlift top sets above, so the landing page and the dashboard agree.

/** The last day of the sample log, a Saturday. */
export const sampleToday = '2026-12-19'

type SampleSet = { date: string; exercise: string; weightKg: number; reps: number }

/** Each lift's top set at the start of the year, at week 41 (28 Sep) and at the end. */
const LIFTS = {
  'Back squat': [100, 120, 140],
  'Bench press': [72.5, 87.5, 100],
  'Overhead press': [45, 52.5, 60],
} as const
const DEADLIFT_START = 115
const HOLIDAY_WEEKS = [32, 33] // August

function generateSampleLog(): SampleSet[] {
  let seed = 20261219
  const random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)]
  const plates = (kg: number) => Math.round(kg / 2.5) * 2.5
  const DAY = 86_400_000
  const iso = (time: number) => new Date(time).toISOString().slice(0, 10)
  const firstRecent = Date.parse(weeks[0].start)
  const start = firstRecent - 41 * 7 * DAY // Monday 15 December 2025: 53 weeks to sampleToday
  const along = (week: number, [first, middle, last]: readonly [number, number, number]) =>
    plates(week <= 41 ? first + ((middle - first) * week) / 41 : middle + ((last - middle) * (week - 41)) / 11)

  const sets: SampleSet[] = []
  const log = (date: string, exercise: string, top: number) => {
    const count = pick([3, 4, 4, 5])
    sets.push({ date, exercise, weightKg: top, reps: pick([1, 2, 3, 3, 5]) })
    for (let i = 1; i < count; i++) sets.push({ date, exercise, weightKg: plates(top * 0.85), reps: 5 })
  }

  for (let week = 0; week < 53; week++) {
    const monday = start + week * 7 * DAY
    const days = week >= 41
      ? trainingDays.filter((d) => Date.parse(d) >= monday && Date.parse(d) < monday + 7 * DAY)
      : HOLIDAY_WEEKS.includes(week) ? [] : [0, 2, 4, 5].filter(() => random() < 0.78).map((offset) => iso(monday + offset * DAY))

    days.forEach((date, i) => {
      if (i % 2 === 0) {
        const deadlift = week >= 41 ? weeks[week - 41].deadliftTopKg : plates(DEADLIFT_START + ((weeks[0].deadliftTopKg - 2.5 - DEADLIFT_START) * week) / 40)
        // Only the week's first deadlift day reaches the top set; later ones stay lighter.
        log(date, 'Deadlift', i === 0 ? deadlift : plates(deadlift * 0.9))
        log(date, 'Overhead press', along(week, LIFTS['Overhead press']))
      } else {
        log(date, 'Back squat', along(week, LIFTS['Back squat']))
        log(date, 'Bench press', along(week, LIFTS['Bench press']))
      }
    })
  }
  return sets
}

export const sampleLog: SampleSet[] = generateSampleLog()
