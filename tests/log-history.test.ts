import { describe, expect, it } from 'vitest'
import { sampleLog, sampleToday, trainingDays, weeks } from '../src/data/sample'
import { activityLevel, activityStart, activityWeeks, dayDetail, exerciseProgress, pointsBetween, trainedDays, type LoggedSet } from '../src/features/log/history'
import { londonToday, mondayOf, shiftMonths } from '../src/lib/dates'

const DAY = 86_400_000
const set = (date: string, exercise: string, weightKg: number, reps = 5): LoggedSet => ({ date, exercise, weightKg, reps })

describe('activityWeeks', () => {
  const grid = activityWeeks('2026-12-24', [set('2026-12-24', 'Deadlift', 100), set('2026-12-24', 'Deadlift', 90), set('2025-12-22', 'Squat', 80)])
  const days = grid.flat()

  it('gives 53 weeks of 7 consecutive days, Monday first, ending in the week of today', () => {
    expect(grid).toHaveLength(53)
    expect(grid.every((w) => w.length === 7)).toBe(true)
    expect(days[0].date).toBe('2025-12-22')
    expect(days.at(-1)!.date).toBe('2026-12-27')
    for (let i = 1; i < days.length; i++) expect(Date.parse(days[i].date) - Date.parse(days[i - 1].date)).toBe(DAY)
  })
  it('counts sets per day and marks only the days after today as future', () => {
    expect(days.find((d) => d.date === '2026-12-24')).toEqual({ date: '2026-12-24', sets: 2, future: false })
    expect(days[0].sets).toBe(1)
    expect(days.filter((d) => d.future).map((d) => d.date)).toEqual(['2026-12-25', '2026-12-26', '2026-12-27'])
  })
})

it('puts set counts into five levels', () => {
  expect([0, 1, 3, 4, 7, 8, 12, 13, 40].map(activityLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4])
})

describe('exerciseProgress', () => {
  const result = exerciseProgress([
    set('2026-01-02', 'bench press', 60, 5),
    set('2026-01-02', 'Bench press ', 70, 3),
    set('2026-01-09', ' Bench  Press', 65, 8),
    set('2026-01-12', ' Bench  Press', 70, 3),
    set('2026-01-14', 'Bench Press', 70, 5),
    set('2026-01-16', 'Bench Press', 60, 5),
    set('2026-01-05', 'Squat', 100),
  ])

  it('groups names whatever their case or spacing, using the latest spelling', () => {
    expect(result.map((e) => e.name)).toEqual(['Bench Press', 'Squat'])
  })
  it('keeps the heaviest set each Monday-to-Sunday week, preferring more reps on a tie, dated by its day', () => {
    expect(result[0].points).toEqual([
      { date: '2026-01-02', topKg: 70, reps: 3 }, // week of 29 Dec
      { date: '2026-01-09', topKg: 65, reps: 8 }, // week of 5 Jan
      { date: '2026-01-14', topKg: 70, reps: 5 }, // week of 12 Jan
    ])
  })
  it('is empty with no sets', () => {
    expect(exerciseProgress([])).toEqual([])
  })
})

it('reads today in UK time, across midnight in summer time', () => {
  expect(londonToday(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02')
  expect(londonToday(new Date('2026-12-24T23:30:00Z'))).toBe('2026-12-24')
})

it('finds the Monday of a week', () => {
  expect(mondayOf('2026-12-27')).toBe('2026-12-21')
  expect(mondayOf('2026-12-21')).toBe('2026-12-21')
})

describe('sampleLog', () => {
  const days = trainedDays(sampleLog)

  it('covers the 53 weeks up to sampleToday and no later', () => {
    expect(days[0] >= mondayOf(activityWeeks(sampleToday, []).flat()[0].date)).toBe(true)
    expect(days.at(-1)).toBe(sampleToday)
  })
  it('matches the landing page sample in the last 12 weeks', () => {
    expect(days.filter((d) => d >= weeks[0].start)).toEqual(trainingDays)
    const deadlift = exerciseProgress(sampleLog).find((e) => e.name === 'Deadlift')!
    for (const w of weeks) expect(deadlift.points.find((p) => mondayOf(p.date) === w.start)?.topKg).toBe(w.deadliftTopKg)
  })
  it('logs only weights a bar can be loaded to', () => {
    for (const s of sampleLog) expect(s.weightKg % 2.5).toBe(0)
  })
  it('includes a rest stretch and enough exercises to choose from', () => {
    expect(exerciseProgress(sampleLog).map((e) => e.name).sort()).toEqual(['Back squat', 'Bench press', 'Deadlift', 'Overhead press'])
    const gaps = days.slice(1).map((d, i) => (Date.parse(d) - Date.parse(days[i])) / DAY)
    expect(Math.max(...gaps)).toBeGreaterThanOrEqual(14)
  })
})

describe('shiftMonths', () => {
  it('moves by whole months, across years', () => {
    expect(shiftMonths('2026-12-24', -1)).toBe('2026-11-24')
    expect(shiftMonths('2026-12-24', -12)).toBe('2025-12-24')
    expect(shiftMonths('2026-01-15', -3)).toBe('2025-10-15')
  })
  it('uses the last day of a shorter month', () => {
    expect(shiftMonths('2026-03-31', -1)).toBe('2026-02-28')
    expect(shiftMonths('2028-03-31', -1)).toBe('2028-02-29')
    expect(shiftMonths('2026-05-31', -6)).toBe('2025-11-30')
  })
})

it('starts the activity calendar on the Monday 52 weeks before this week', () => {
  expect(activityStart('2026-12-24')).toBe('2025-12-22')
  expect(activityStart('2026-12-24')).toBe(activityWeeks('2026-12-24', []).flat()[0].date)
})

it('keeps the points in a range, both ends included, either end open', () => {
  const points = ['2026-01-05', '2026-02-02', '2026-03-02'].map((date) => ({ date, topKg: 100, reps: 1 }))
  expect(pointsBetween(points, '2026-02-02', '2026-03-02').map((p) => p.date)).toEqual(['2026-02-02', '2026-03-02'])
  expect(pointsBetween(points, '2026-02-03').map((p) => p.date)).toEqual(['2026-03-02'])
  expect(pointsBetween(points, undefined, '2026-01-05').map((p) => p.date)).toEqual(['2026-01-05'])
  expect(pointsBetween(points)).toHaveLength(3)
})

describe('dayDetail', () => {
  const sets = [
    set('2026-12-17', 'Deadlift', 180, 1),
    set('2026-12-17', 'Bench press', 100, 3),
    set('2026-12-17', 'deadlift ', 152.5, 5),
    set('2026-12-18', 'Deadlift', 200, 1),
  ]
  it('groups a day\'s sets by exercise, in the order logged', () => {
    expect(dayDetail(sets, '2026-12-17')).toEqual([
      { name: 'Deadlift', sets: [{ weightKg: 180, reps: 1 }, { weightKg: 152.5, reps: 5 }] },
      { name: 'Bench press', sets: [{ weightKg: 100, reps: 3 }] },
    ])
  })
  it('is empty on a rest day', () => {
    expect(dayDetail(sets, '2026-12-16')).toEqual([])
  })
})
