export const site = {
  name: 'Level-Up',
  /** Signed-in visitors land on their log; the proxy sends everyone else to /auth/sign-in, which returns them to /log. */
  ctaHref: '/log',
} as const
