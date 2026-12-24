import { describe, expect, it } from 'vitest'
import { linearScale, niceTicks } from '../src/sections/analytics/scale'

describe('linearScale', () => {
  it('maps a value into the range', () => {
    expect(linearScale([0, 100], [200, 0])(25)).toBe(150)
  })

  it('handles an inverted domain', () => {
    expect(linearScale([100, 0], [0, 200])(25)).toBe(150)
  })

  it('returns the middle of the range for a zero-width domain', () => {
    expect(linearScale([5, 5], [0, 200])(5)).toBe(100)
  })
})

describe('niceTicks', () => {
  it('gives whole tens for the deadlift range', () => {
    expect(niceTicks(150, 180, 4)).toEqual([150, 160, 170, 180])
  })

  it('gives round steps that cover a large range', () => {
    const ticks = niceTicks(0, 23000, 5)
    expect(ticks.every(Number.isFinite)).toBe(true)
    expect(ticks[0]).toBeLessThanOrEqual(0)
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(23000)
    const step = ticks[1] - ticks[0]
    expect([1, 2, 5]).toContain(step / 10 ** Math.floor(Math.log10(step)))
    ticks.slice(1).forEach((tick, i) => expect(tick - ticks[i]).toBe(step))
  })

  it('keeps fractional steps free of rounding noise', () => {
    expect(niceTicks(0, 0.3, 4)).toEqual([0, 0.1, 0.2, 0.3])
  })

  it('returns a single tick when there is no span', () => {
    expect(niceTicks(10, 10, 4)).toEqual([10])
  })
})
