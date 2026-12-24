import type { NextConfig } from 'next'

const config: NextConfig = {
  // The dev badge would sit over the hero in tests, screenshots and the fallback stills.
  devIndicators: false,
  // Workout photos go through a server action: 4 MB file plus form overhead.
  experimental: { serverActions: { bodySizeLimit: '5mb' } },
}

export default config
