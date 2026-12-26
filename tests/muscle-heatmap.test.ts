import { describe, expect, it } from 'vitest'
import { sampleLog } from '../src/data/sample'
import type { LoggedSet } from '../src/features/log/history'
import { BUILT_IN, isMuscle, MUSCLES, parseTag, resolveTag, type UserTags } from '../src/features/muscles/catalogue'
import { HEAT_STARTS, heatLevel, muscleLoad } from '../src/features/muscles/heatmap'

const set = (date: string, exercise: string): LoggedSet => ({ date, exercise, weightKg: 100, reps: 5 })
const builtIn = (name: string) => resolveTag(name)

describe('catalogue', () => {
  it('tags every exercise in the sample log', () => {
    const names = [...new Set(sampleLog.map((s) => s.exercise))]
    expect(names.filter((n) => !resolveTag(n))).toEqual([])
  })
  it('uses only known muscles, never the same muscle as main and supporting', () => {
    for (const [name, tag] of Object.entries(BUILT_IN)) {
      expect(tag.primary.length, name).toBeGreaterThan(0)
      expect([...tag.primary, ...tag.secondary].every(isMuscle), name).toBe(true)
      expect(tag.secondary.filter((m) => tag.primary.includes(m)), name).toEqual([])
    }
  })
  it('matches names whatever their case or spacing', () => {
    expect(resolveTag('  Bench   PRESS ')).toBe(BUILT_IN['bench press'])
    expect(resolveTag('RDL')).toBe(BUILT_IN['romanian deadlift'])
  })
  it("prefers the user's own tag to the built-in one", () => {
    const mine: UserTags = { 'bench press': { primary: ['triceps'], secondary: [] } }
    expect(resolveTag('Bench Press', mine)).toEqual({ primary: ['triceps'], secondary: [] })
    expect(resolveTag('Zercher carry')).toBeUndefined()
  })
})

describe('parseTag', () => {
  const form = (fields: [string, string][]) => {
    const f = new FormData()
    for (const [k, v] of fields) f.append(k, v)
    return f
  }
  it('reads repeated fields, drops unknown values and duplicates, and keeps main over supporting', () => {
    expect(parseTag(form([['primary', 'chest'], ['primary', 'chest'], ['primary', 'wings'], ['secondary', 'chest'], ['secondary', 'triceps']])))
      .toEqual({ primary: ['chest'], secondary: ['triceps'] })
  })
  it('gives no tag without a main muscle', () => {
    expect(parseTag(form([['secondary', 'triceps']]))).toBeUndefined()
    expect(parseTag(form([]))).toBeUndefined()
  })
})

describe('muscleLoad', () => {
  it('counts a main muscle as one set and a supporting muscle as half', () => {
    const { load } = muscleLoad([set('2026-12-24', 'Bench press'), set('2026-12-24', 'Bench press')], builtIn, '2026-12-24', 7)
    expect(load.chest).toBe(2)
    expect(load.triceps).toBe(1)
    expect(load['front-delts']).toBe(1)
    expect(load.quads).toBe(0)
    expect(Object.keys(load).sort()).toEqual([...MUSCLES].sort())
  })
  it('covers today and the 6 or 29 days before it, and nothing after today', () => {
    const sets = ['2026-11-25', '2026-11-26', '2026-12-17', '2026-12-18', '2026-12-24', '2026-12-25'].map((d) => set(d, 'Lateral raise'))
    expect(muscleLoad(sets, builtIn, '2026-12-24', 7).load['side-delts']).toBe(2) // 18th and 24th
    expect(muscleLoad(sets, builtIn, '2026-12-24', 30).load['side-delts']).toBe(5) // from 25 Nov
  })
  it('lists untagged exercises, most sets first, without adding them to any muscle', () => {
    const { load, untagged } = muscleLoad(
      [set('2026-12-24', 'Sled push'), set('2026-12-24', 'sled  push'), set('2026-12-23', 'Zercher carry'), set('2026-12-01', 'Old thing')],
      builtIn, '2026-12-24', 7,
    )
    expect(untagged).toEqual([{ name: 'Sled push', sets: 2 }, { name: 'Zercher carry', sets: 1 }])
    expect(Object.values(load).every((n) => n === 0)).toBe(true)
  })
  it('lights up the sample log', () => {
    const { load, untagged } = muscleLoad(sampleLog, builtIn, '2026-12-19', 30)
    expect(untagged).toEqual([])
    expect(load.glutes).toBeGreaterThan(0)
    expect(load.chest).toBeGreaterThan(0)
  })
})

it('puts weighted sets into five levels per period', () => {
  expect([0, 0.5, 3.5, 4, 8, 12, 40].map((n) => heatLevel(n, 7))).toEqual([0, 1, 1, 2, 3, 4, 4])
  expect(HEAT_STARTS[30].map((n) => heatLevel(n, 30))).toEqual([1, 2, 3, 4])
  expect(heatLevel(15.5, 30)).toBe(1)
})
