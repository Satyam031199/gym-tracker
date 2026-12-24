/**
 * Asks node-postgres for full certificate checks on a connection string.
 * Neon's strings say sslmode=require. pg already treats that as verify-full but warns that pg v9 will weaken it
 * to libpq's meaning (encrypt only, no certificate check). Saying verify-full keeps today's behaviour and the warning goes.
 */
export function withVerifyFull(connectionString: string | undefined): string | undefined {
  if (!connectionString) return connectionString
  const url = new URL(connectionString)
  const mode = url.searchParams.get('sslmode')
  if (mode === 'prefer' || mode === 'require' || mode === 'verify-ca') url.searchParams.set('sslmode', 'verify-full')
  return url.toString()
}
