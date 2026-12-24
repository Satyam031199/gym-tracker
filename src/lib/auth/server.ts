import { createNeonAuth } from '@neon/auth/next/server'

/** Server-side Neon Auth: session lookups, the /api/auth proxy and route protection. */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
})

/** The signed-in user's id, or null. Check this in every page, action and route that reads or changes private data. */
export async function currentUserId(): Promise<string | null> {
  const { data: session } = await auth.getSession()
  return session?.user?.id ?? null
}
