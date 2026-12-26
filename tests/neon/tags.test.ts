import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import { listTags, saveTag } from '../../src/features/muscles/tags'
import { db } from '../../src/lib/db'

// Random ids that match no real account, so nothing here can touch a real user's data.
const alice = randomUUID()
const bob = randomUUID()

afterAll(async () => {
  for (const user of [alice, bob]) await db().query('delete from exercise_muscle where user_id = $1', [user])
  await db().end()
})

describe('exercise muscle tags', () => {
  it('saves a tag under the matching key, replaces it, and only its owner sees it', async () => {
    await saveTag(alice, '  Sled   Push ', { primary: ['quads'], secondary: ['calves'] })
    expect(await listTags(alice)).toEqual({ 'sled push': { primary: ['quads'], secondary: ['calves'] } })
    expect(await listTags(bob)).toEqual({})

    await saveTag(alice, 'sled push', { primary: ['glutes', 'quads'], secondary: [] })
    expect(await listTags(alice)).toEqual({ 'sled push': { primary: ['glutes', 'quads'], secondary: [] } })
  })

  it('refuses a tag with no main muscle or an unknown one', async () => {
    await expect(saveTag(alice, 'x', { primary: [], secondary: [] })).rejects.toThrow()
    // @ts-expect-error: an unknown muscle, as a forged form post could send
    await expect(saveTag(alice, 'x', { primary: ['wings'], secondary: [] })).rejects.toThrow()
  })
})
