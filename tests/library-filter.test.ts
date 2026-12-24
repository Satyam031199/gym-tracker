import { describe, expect, it } from 'vitest'
import { exercises } from '../src/data/sample'
import { filterExercises, pickSelected, type LibraryFilter } from '../src/sections/library/filter'

const none: LibraryFilter = { query: '', muscle: null, equipment: null }
const ids = (list: { id: string }[]) => list.map((e) => e.id)

describe('filterExercises', () => {
  it('returns all 20 in their original order for an empty filter', () => {
    const result = filterExercises(exercises, none)
    expect(result).toHaveLength(20)
    expect(ids(result)).toEqual(ids(exercises))
  })

  it('matches names ignoring case and stray spaces', () => {
    expect(ids(filterExercises(exercises, { ...none, query: '  ROW ' }))).toEqual(['barbell-row', 'seated-cable-row'])
  })

  it('requires both muscle and equipment to match', () => {
    expect(ids(filterExercises(exercises, { ...none, muscle: 'Legs', equipment: 'Barbell' }))).toEqual(['back-squat'])
  })

  it('returns nothing when no name matches', () => {
    expect(filterExercises(exercises, { ...none, query: 'zzz' })).toEqual([])
  })
})

describe('pickSelected', () => {
  const results = exercises.slice(0, 3)

  it('keeps the selected exercise while it is in the results', () => {
    expect(pickSelected(results, results[2].id)).toBe(results[2])
  })

  it('falls back to the first result', () => {
    expect(pickSelected(results, 'back-squat')).toBe(results[0])
    expect(pickSelected(results, null)).toBe(results[0])
  })

  it('returns null when there are no results', () => {
    expect(pickSelected([], 'deadlift')).toBeNull()
  })
})
