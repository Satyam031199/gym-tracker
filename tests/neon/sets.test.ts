import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import { addSet, deleteSet, listSets, updateSet } from '../../src/features/log/sets'
import { db } from '../../src/lib/db'

// Random ids that match no real account, so nothing here can touch a real user's data.
const alice = randomUUID()
const bob = randomUUID()

afterAll(async () => {
  for (const user of [alice, bob]) {
    await db().query('delete from workout_set where user_id = $1', [user])
  }
  await db().end()
})

describe('Neon Postgres', () => {
  it('saves a set that only its owner can see or delete', async () => {
    const set = await addSet(alice, { exercise: 'Test deadlift', weightKg: 180, reps: 1 })
    expect((await listSets(alice)).map((s) => s.id)).toEqual([set.id])
    expect(await listSets(bob)).toEqual([])

    expect(await deleteSet(bob, set.id)).toBe(false)
    expect(await listSets(alice)).toHaveLength(1)
    expect(await deleteSet(alice, set.id)).toBe(true)
    expect(await listSets(alice)).toEqual([])
  })

  it('lets only its owner change a set, keeping when it was logged', async () => {
    const set = await addSet(alice, { exercise: 'Test squat', weightKg: 100, reps: 5 })
    const change = { exercise: 'Test front squat', weightKg: 102.5, reps: 3 }

    expect(await updateSet(bob, set.id, change)).toBe(false)
    expect(await listSets(alice)).toEqual([set])
    expect(await updateSet(alice, set.id, change)).toBe(true)
    expect(await listSets(alice)).toEqual([{ ...set, ...change }])
    await deleteSet(alice, set.id)
  })

  it('rejects malformed ids without querying', async () => {
    expect(await deleteSet(alice, "x' or 1=1 --")).toBe(false)
    expect(await updateSet(alice, "x' or 1=1 --", { exercise: 'x', weightKg: 1, reps: 1 })).toBe(false)
  })
})
