import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import { addSet, deleteSet, listSets, photoUrl } from '../../src/features/log/sets'
import { detectImage } from '../../src/features/log/validate'
import { db } from '../../src/lib/db'
import { BUCKET, storage } from '../../src/lib/storage'

// Random ids that match no real account, so nothing here can touch a real user's data.
const alice = randomUUID()
const bob = randomUUID()
const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64'))

afterAll(async () => {
  for (const user of [alice, bob]) {
    const { rows } = await db().query<{ photo_key: string | null }>('delete from workout_set where user_id = $1 returning photo_key', [user])
    for (const r of rows) if (r.photo_key) await storage().delete(r.photo_key).catch(() => {})
  }
  await db().end()
})

describe('Neon Postgres and Object Storage', () => {
  it('saves a set with a private photo, and only its owner can see or delete it', async () => {
    const set = await addSet(alice, { exercise: 'Test deadlift', weightKg: 180, reps: 1 }, { bytes: png, type: detectImage(png)! })
    expect(set.photoKey).toMatch(new RegExp(`^users/${alice}/[0-9a-f-]{36}\\.png$`))

    // Postgres: the row is stored and only listed for its owner.
    expect((await listSets(alice)).map((s) => s.id)).toEqual([set.id])
    expect(await listSets(bob)).toEqual([])

    // Storage: the object round-trips byte for byte.
    const stored = new Uint8Array(await (await storage().download(set.photoKey!)).arrayBuffer())
    expect(Buffer.compare(stored, png)).toBe(0)

    // A signed link works; the bare object URL does not, because the bucket is private.
    const signed = await fetch(await photoUrl(set.photoKey!))
    expect(signed.status).toBe(200)
    expect(Buffer.compare(new Uint8Array(await signed.arrayBuffer()), png)).toBe(0)
    const bare = await fetch(`${process.env.AWS_ENDPOINT_URL_S3!.replace(/\/$/, '')}/${BUCKET}/${set.photoKey}`)
    expect(bare.status).toBeGreaterThanOrEqual(400)

    // Someone else cannot delete it; the owner can, and the photo goes too.
    expect(await deleteSet(bob, set.id)).toBe(false)
    expect(await listSets(alice)).toHaveLength(1)
    expect(await deleteSet(alice, set.id)).toBe(true)
    expect(await listSets(alice)).toEqual([])
    expect(await storage().exists(set.photoKey!)).toBe(false)
  })

  it('rejects malformed ids without querying', async () => {
    expect(await deleteSet(alice, "x' or 1=1 --")).toBe(false)
  })
})
