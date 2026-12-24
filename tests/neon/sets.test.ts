import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import { addSet, deleteSet, listSets } from '../../src/features/log/sets'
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

  it('rejects malformed ids without querying', async () => {
    expect(await deleteSet(alice, "x' or 1=1 --")).toBe(false)
  })
})
