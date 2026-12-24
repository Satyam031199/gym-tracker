import { describe, expect, it } from 'vitest'
import { trainingDays } from '../src/data/sample'
import { calendarWeeks, streakStats } from '../src/sections/progress/calendar'

const DAY = 86_400_000

describe('calendarWeeks', () => {
  const grid = calendarWeeks('2026-09-28', 12, trainingDays)
  const days = grid.flat()

  it('gives 12 weeks of 7 days, Monday first', () => {
    expect(grid).toHaveLength(12)
    expect(grid.every((week) => week.length === 7)).toBe(true)
    expect(days[0].date).toBe('2026-09-28')
    expect(days.at(-1)!.date).toBe('2026-12-20')
  })

  // The clocks go back on 25 October 2026, inside this range.
  it('has 84 unique, consecutive dates across the clock change', () => {
    expect(new Set(days.map((d) => d.date)).size).toBe(84)
    for (let i = 1; i < days.length; i++) {
      expect(Date.parse(days[i].date) - Date.parse(days[i - 1].date)).toBe(DAY)
    }
  })

  it('marks exactly the trained days', () => {
    expect(days.filter((d) => d.trained).map((d) => d.date)).toEqual(trainingDays)
  })

  it('ignores a trained date outside the range', () => {
    const result = calendarWeeks('2026-09-28', 1, ['2026-09-27', '2026-09-29', '2026-10-05']).flat()
    expect(result.filter((d) => d.trained).map((d) => d.date)).toEqual(['2026-09-29'])
  })
})

describe('streakStats', () => {
  it('counts every session', () => {
    expect(streakStats(trainingDays).sessions).toBe(trainingDays.length)
  })

  it('finds the longest run of weeks with at least 3 sessions', () => {
    const trained = [
      '2026-09-28', '2026-09-30', '2026-10-02',
      '2026-10-05', '2026-10-07', '2026-10-11', // a Sunday stays in the week that began on the 5th
      '2026-10-12', '2026-10-14',
    ]
    expect(streakStats(trained)).toEqual({ sessions: 8, longestWeeklyRun: 2 })
  })

  it('breaks the run on a week with no sessions', () => {
    const trained = [
      '2026-09-28', '2026-09-30', '2026-10-02',
      '2026-10-12', '2026-10-14', '2026-10-16',
    ]
    expect(streakStats(trained).longestWeeklyRun).toBe(1)
  })

  it('is zero with no sessions', () => {
    expect(streakStats([])).toEqual({ sessions: 0, longestWeeklyRun: 0 })
  })
})
