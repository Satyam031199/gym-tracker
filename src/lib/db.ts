import { Pool } from 'pg'
import { withVerifyFull } from './pg-url'

const cache = globalThis as unknown as { pgPool?: Pool }

/**
 * One node-postgres pool per server process, on Neon's pooled connection string.
 * The app runs as a long-lived Node.js server, so a reused pool fits better than a per-request HTTP driver.
 */
export function db(): Pool {
  cache.pgPool ??= new Pool({ connectionString: withVerifyFull(process.env.DATABASE_URL), max: 5 })
  return cache.pgPool
}
