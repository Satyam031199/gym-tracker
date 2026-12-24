import { describe, expect, it } from 'vitest'
import { demoSets } from '../src/data/sample'
import { initialLog, logReducer, parseDemoSet } from '../src/sections/tracking/log'

describe('initialLog', () => {
  it('returns the sample sets with ids from 1, none done', () => {
    expect(initialLog()).toEqual(demoSets.map((s, i) => ({ ...s, id: i + 1, done: false })))
  })
})

describe('logReducer', () => {
  const set = { kg: 180, reps: 1 }

  it('appends with an id one higher than the current maximum', () => {
    const next = logReducer(initialLog(), { type: 'add', set })
    expect(next).toHaveLength(demoSets.length + 1)
    expect(next.at(-1)).toEqual({ ...set, id: demoSets.length + 1, done: false })
  })

  it('does not reuse a surviving id after a remove', () => {
    const next = logReducer(logReducer(initialLog(), { type: 'remove', id: 1 }), { type: 'add', set })
    expect(next.map((s) => s.id)).toEqual([2, 3, 4])
  })

  it('starts again at 1 when every set has been removed', () => {
    expect(logReducer([], { type: 'add', set })).toEqual([{ ...set, id: 1, done: false }])
  })

  it('toggles only the matching set', () => {
    const once = logReducer(initialLog(), { type: 'toggle', id: 2 })
    expect(once.map((s) => s.done)).toEqual([false, true, false])
    expect(logReducer(once, { type: 'toggle', id: 2 })).toEqual(initialLog())
  })

  it('removes only the matching set', () => {
    expect(logReducer(initialLog(), { type: 'remove', id: 2 }).map((s) => s.id)).toEqual([1, 3])
  })

  it('leaves the state unchanged for an unknown id', () => {
    const state = initialLog()
    expect(logReducer(state, { type: 'toggle', id: 99 })).toBe(state)
    expect(logReducer(state, { type: 'remove', id: 99 })).toBe(state)
  })
})

describe('parseDemoSet', () => {
  it('accepts a weight and reps, with stray spaces', () => {
    expect(parseDemoSet('180', '1')).toEqual({ kg: 180, reps: 1 })
    expect(parseDemoSet(' 182.5 ', '3')).toEqual({ kg: 182.5, reps: 3 })
  })

  it.each([['', '5'], ['100', ''], ['   ', '5'], ['1.234', '5'], ['100', '2.5']])('rejects weight %j with reps %j', (kg, reps) => {
    expect(parseDemoSet(kg, reps)).toEqual({ error: expect.any(String) })
  })
})
