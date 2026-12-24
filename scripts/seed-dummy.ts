/**
 * Fills one account's log with about six months of made-up training, so the log page has something to show.
 *
 *   npm run db:seed-dummy -- --email you@example.com            dry run: prints what it would add, changes nothing
 *   npm run db:seed-dummy -- --email you@example.com --write    adds the sets
 *   npm run db:seed-dummy -- --email you@example.com --remove   deletes every dummy set it added, and nothing else
 *
 * workout_set has no column to mark test data, so every dummy set is logged at exactly .424242 of a second.
 * Sets logged through the app get now(), whose microseconds are effectively random, so --remove can find
 * the dummy sets by that mark without touching real ones.
 */
import pg from 'pg'
import { withVerifyFull } from '../src/lib/pg-url'

const MARK_MICROS = 424242
const WEEKS = 26
const DAY = 86_400_000

const args = process.argv.slice(2)
const email = args[args.indexOf('--email') + 1]
const mode = args.includes('--remove') ? 'remove' : args.includes('--write') ? 'write' : 'dry-run'
if (!args.includes('--email') || !email || email.startsWith('--')) throw new Error('Pass the account to fill: --email you@example.com')

const url = process.env.DATABASE_URL_UNPOOLED
if (!url) throw new Error('DATABASE_URL_UNPOOLED is not set. Run `neon env pull` first.')

type DummySet = { loggedAt: Date; exercise: string; weightKg: number; reps: number }

/** Same seed, same sets: a re-run after --remove gives the same log. */
function generate(today: Date): DummySet[] {
  let seed = 20261225
  const random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)]
  const plates = (kg: number) => Math.round(kg / 2.5) * 2.5

  // Four sessions a week, upper and lower alternating. Each lift: [start kg, end kg] for its top set, and its usual reps.
  const sessions = [
    [['Back squat', 90, 120, 5], ['Romanian deadlift', 70, 95, 8], ['Leg press', 140, 190, 10]],
    [['Bench press', 65, 82.5, 5], ['Barbell row', 55, 72.5, 8], ['Lateral raise', 8, 12, 12]],
    [['Deadlift', 120, 155, 3], ['Front squat', 60, 80, 6], ['Calf raise', 60, 90, 12]],
    [['Overhead press', 40, 52.5, 5], ['Pull-up', 0, 15, 6], ['Dumbbell press', 22, 30, 10]],
  ] as const
  const weekday = [0, 1, 3, 4] // Mon, Tue, Thu, Fri

  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  const thisMonday = todayUtc - ((new Date(todayUtc).getUTCDay() + 6) % 7) * DAY
  const firstMonday = thisMonday - (WEEKS - 1) * 7 * DAY
  const sets: DummySet[] = []

  for (let week = 0; week < WEEKS; week++) {
    const deload = week % 6 === 5 // every sixth week is lighter, as a deload would be
    const away = week === 14 // one week off
    if (away) continue
    sessions.forEach((lifts, s) => {
      const day = firstMonday + (week * 7 + weekday[s]) * DAY
      if (day >= todayUtc || random() < 0.12) return // nothing today or later, and the odd missed session
      // The session starts between 17:30 and 19:00 UTC, and each set follows the last by 2 to 4 minutes.
      let at = day + (17.5 + random() * 1.5) * 3_600_000
      for (const [exercise, start, end, reps] of lifts) {
        const top = plates((start + ((end - start) * week) / (WEEKS - 1)) * (deload ? 0.8 : 1) + (random() - 0.5) * 2.5)
        const count = deload ? 2 : pick([3, 3, 4])
        for (let i = 0; i < count; i++) {
          const first = i === 0
          sets.push({
            loggedAt: new Date(Math.floor(at / 1000) * 1000), // whole seconds: the mark is added on insert
            exercise,
            weightKg: Math.max(0, first ? top : plates(top * 0.9)),
            reps: Math.max(1, reps + (first ? pick([-1, 0, 0, 1]) : pick([0, 1, 2]))),
          })
          at += (2 + random() * 2) * 60_000
        }
      }
    })
  }
  return sets
}

const client = new pg.Client({ connectionString: withVerifyFull(url) })
await client.connect()
try {
  const users = await client.query<{ id: string }>('select id from neon_auth."user" where lower(email) = lower($1)', [email])
  if (users.rows.length !== 1) throw new Error(`Found ${users.rows.length} accounts with that email. Nothing was changed.`)
  const userId = users.rows[0].id
  const marked = 'user_id = $1 and (extract(microseconds from logged_at)::bigint % 1000000) = ' + MARK_MICROS
  const existing = Number((await client.query(`select count(*) from workout_set where ${marked}`, [userId])).rows[0].count)
  const real = Number((await client.query('select count(*) from workout_set where user_id = $1', [userId])).rows[0].count) - existing

  if (mode === 'remove') {
    const { rowCount } = await client.query(`delete from workout_set where ${marked}`, [userId])
    console.log(`Removed ${rowCount} dummy sets. ${real} other sets left as they were.`)
  } else if (existing > 0) {
    console.log(`This account already has ${existing} dummy sets. Run with --remove first to start again. Nothing was changed.`)
  } else {
    const sets = generate(new Date())
    const days = new Set(sets.map((s) => s.loggedAt.toISOString().slice(0, 10))).size
    console.log(`${sets.length} sets over ${days} days, ${sets[0].loggedAt.toISOString().slice(0, 10)} to ${sets.at(-1)!.loggedAt.toISOString().slice(0, 10)}. The account has ${real} real sets, which are not touched.`)
    if (mode === 'dry-run') {
      console.log('Dry run: nothing was written. Add --write to add them.')
    } else {
      await client.query('begin')
      try {
        // One insert per 500 rows keeps each statement well under Postgres's parameter limit.
        for (let i = 0; i < sets.length; i += 500) {
          const chunk = sets.slice(i, i + 500)
          await client.query(
            `insert into workout_set (user_id, exercise, weight_kg, reps, logged_at) values ${chunk.map((_, j) => `($1, $${j * 4 + 2}, $${j * 4 + 3}, $${j * 4 + 4}, $${j * 4 + 5})`).join(', ')}`,
            [userId, ...chunk.flatMap((s) => [s.exercise, s.weightKg, s.reps, s.loggedAt.toISOString().replace(/\.\d{3}Z$/, `.${MARK_MICROS}Z`)])],
          )
        }
        await client.query('commit')
        console.log(`Added ${sets.length} dummy sets. Remove them with --remove.`)
      } catch (error) {
        await client.query('rollback')
        throw error
      }
    }
  }
} finally {
  await client.end()
}
