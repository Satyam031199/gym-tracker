/** Applies db/migrations/*.sql in name order, once each, over the direct (unpooled) connection. */
import { readdir, readFile } from 'node:fs/promises'
import pg from 'pg'
import { withVerifyFull } from '../src/lib/pg-url'

const url = process.env.DATABASE_URL_UNPOOLED
if (!url) throw new Error('DATABASE_URL_UNPOOLED is not set. Run `neon deploy` or `neon env pull` first.')

const dir = new URL('../db/migrations/', import.meta.url)
const client = new pg.Client({ connectionString: withVerifyFull(url) })
await client.connect()
try {
  await client.query('select pg_advisory_lock(hashtext($1))', ['schema_migrations'])
  await client.query('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())')
  const done = new Set((await client.query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name))
  const pending = (await readdir(dir)).filter((f) => f.endsWith('.sql') && !done.has(f)).sort()
  for (const name of pending) {
    await client.query('begin')
    try {
      await client.query(await readFile(new URL(name, dir), 'utf8'))
      await client.query('insert into schema_migrations (name) values ($1)', [name])
      await client.query('commit')
      console.log(`applied ${name}`)
    } catch (error) {
      await client.query('rollback')
      throw error
    }
  }
  if (!pending.length) console.log('database is up to date')
} finally {
  await client.end()
}
