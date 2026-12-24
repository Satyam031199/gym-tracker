import { auth } from './lib/auth/server'

/**
 * Sends signed-out visitors to sign-in and refreshes sessions.
 * Only private pages are matched, so the public hero and its model and images never pass through auth.
 * This is a convenience redirect, not the security check: every page and action checks the session itself.
 */
export default auth.middleware({ loginUrl: '/auth/sign-in' })

export const config = { matcher: ['/log/:path*'] }
