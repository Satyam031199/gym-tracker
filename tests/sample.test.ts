import { describe, expect, it } from 'vitest'
import { EQUIPMENT, MUSCLES, exercises, improvements, records, trainingDays, weeks } from '../src/data/sample'

const DAY = 86_400_000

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

it('has a 180 kg single as the heaviest deadlift record, set in the last week', () => {
  const best = records.filter((r) => r.exercise === 'Deadlift').sort((a, b) => b.kg - a.kg)[0]
  expect(best).toMatchObject({ kg: 180, reps: 1 })
  expect(best.date >= '2026-12-14' && best.date <= '2026-12-20').toBe(true)
})

it('has sorted, unique training days in range that include every record date', () => {
  expect(trainingDays).toEqual([...new Set(trainingDays)].sort())
  expect(trainingDays[0] >= '2026-09-28').toBe(true)
  expect(trainingDays[trainingDays.length - 1] <= '2026-12-20').toBe(true)
  for (const r of records) expect(trainingDays).toContain(r.date)
})

it('has 20 distinct exercises covering every muscle group', () => {
  expect(exercises).toHaveLength(20)
  expect(new Set(exercises.map((e) => e.id)).size).toBe(20)
  expect(exercises.map((e) => e.id)).toContain('deadlift')
  for (const e of exercises) {
    expect(MUSCLES).toContain(e.muscle)
    expect(EQUIPMENT).toContain(e.equipment)
  }
  for (const m of MUSCLES) expect(exercises.some((e) => e.muscle === m)).toBe(true)
})

it('shows the deadlift improving to 180 kg', () => {
  expect(improvements.find((i) => i.label === 'Deadlift')?.after).toBe(180)
})
