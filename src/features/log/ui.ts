/** Shared class names for the account and log pages. */
export const field = 'mt-1.5 block w-full rounded-lg border border-ink/20 bg-chalk px-3 py-2.5 text-[15px] text-ink outline-none focus:border-ink'
export const label = 'block text-sm font-medium text-steel'
export const primary = 'inline-flex justify-center rounded-full bg-cta px-6 py-3 text-[15px] font-semibold text-white transition hover:brightness-90 disabled:opacity-60'
export const secondary = 'inline-flex items-center justify-center gap-3 rounded-full border border-ink/25 bg-chalk px-6 py-3 text-[15px] font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60'
export const quiet = 'rounded-full border border-ink/30 px-4 py-2 text-sm font-medium transition-colors hover:border-ink'

/** One hue, light to dark (light to bright in dark mode), for the activity calendar and the body heatmap. Level 0 is none. */
export const SHADES = ['bg-ink/10', 'bg-ink/30', 'bg-ink/55', 'bg-ink/80', 'bg-ink'] as const
/** The same shades as SVG fills. */
export const FILL_SHADES = ['fill-ink/10', 'fill-ink/30', 'fill-ink/55', 'fill-ink/80', 'fill-ink'] as const
