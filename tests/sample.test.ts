import { describe, expect, it } from 'vitest'
import { improvements, trainingDays, weeks } from '../src/data/sample'

const DAY = 86_400_000
const weekOf = (date: string) => weeks.find((w) => Date.parse(date) >= Date.parse(w.start) && Date.parse(date) < Date.parse(w.start) + 7 * DAY)

describe('weeks', () => {
  it('covers 12 consecutive Mondays', () => {
    expect(weeks).toHaveLength(12)
    expect(weeks[0].start).toBe('2026-09-28')
    expect(weeks[11].start).toBe('2026-12-14')
    for (let i = 1; i < weeks.length; i++) expect(Date.parse(weeks[i].start) - Date.parse(weeks[i - 1].start)).toBe(7 * DAY)
  })
  it('builds the deadlift up to 180 kg without going backwards', () => {
    for (let i = 1; i < weeks.length; i++) expect(weeks[i].deadliftTopKg).toBeGreaterThanOrEqual(weeks[i - 1].deadliftTopKg)
    expect(weeks[11].deadliftTopKg).toBe(180)
    for (const w of weeks) expect(w.volumeKg).toBeGreaterThan(w.deadliftTopKg)
  })
})

it('has sorted, unique training days in range', () => {
  expect(trainingDays).toEqual([...new Set(trainingDays)].sort())
  expect(trainingDays[0] >= '2026-09-28').toBe(true)
  expect(trainingDays[trainingDays.length - 1] <= '2026-12-20').toBe(true)
})

it('shows the deadlift improving to 180 kg', () => {
  expect(improvements.find((i) => i.label === 'Deadlift')?.after).toBe(180)
})

it('starts the deadlift improvement from the first week\'s top set', () => {
  expect(improvements.find((i) => i.label === 'Deadlift')?.before).toBe(weeks[0].deadliftTopKg)
})

it('counts the sessions improvement from the training days in the first and last four weeks', () => {
  const inWeeks = (from: typeof weeks) => trainingDays.filter((d) => from.includes(weekOf(d)!)).length
  expect(improvements.find((i) => i.unit === 'sessions')).toMatchObject({ before: inWeeks(weeks.slice(0, 4)), after: inWeeks(weeks.slice(-4)) })
})
