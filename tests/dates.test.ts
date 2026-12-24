import { describe, expect, it } from 'vitest'
import { DAY, formatDay, formatWeekday, toTime } from '../src/lib/dates'

describe('formatDay', () => {
  it('shortens September to three letters', () => {
    expect(formatDay('2026-09-28')).toBe('28 Sep')
    expect(formatDay('2026-10-05')).toBe('5 Oct')
  })
  it('reads the UTC day either side of midnight', () => {
    expect(formatDay('2026-09-30T23:59:59Z')).toBe('30 Sep')
    expect(formatDay('2026-10-01T00:00:00Z')).toBe('1 Oct')
  })
})

describe('formatWeekday', () => {
  it('names the UTC day of the week', () => {
    expect(formatWeekday('2026-09-28')).toBe('Mon')
    expect(formatWeekday('2026-10-04T23:59:59Z')).toBe('Sun')
    expect(formatWeekday('2026-10-05T00:00:00Z')).toBe('Mon')
  })
})

it('gives whole UTC days from toTime, across a UK clock change', () => {
  expect(toTime('2026-09-28')).toBe(Date.UTC(2026, 8, 28))
  expect(toTime('2026-10-26') - toTime('2026-10-25')).toBe(DAY)
})
