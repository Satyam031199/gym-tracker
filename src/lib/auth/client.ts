'use client'

import { createAuthClient } from '@neon/auth/next'

/** Browser client. Talks to the same-origin proxy at /api/auth. */
export const authClient = createAuthClient()
