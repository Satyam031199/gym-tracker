import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { site } from '../config/site'
import './globals.css'

export const metadata: Metadata = {
  title: {
    // Used by pages without their own title, such as the landing page.
    default: `${site.name} · Train Smarter. Track Everything.`,
    template: `%s · ${site.name}`,
  },
  description: 'Log every set, see your strength build and know when you have hit a personal record.',
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' }

/**
 * Runs before first paint so a saved dark choice never flashes light.
 * It also creates the theme-color tag: if React rendered that tag, changing it here would leave a duplicate after hydration.
 */
const themeScript = `(() => {
  let dark = false
  try { dark = localStorage.getItem('theme') === 'dark' } catch {}
  if (dark) document.documentElement.dataset.theme = 'dark'
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = dark ? '#1e2226' : '#d5dade'
  document.head.append(meta)
})()`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script above may set data-theme before React hydrates.
    <html lang="en-GB" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  )
}
