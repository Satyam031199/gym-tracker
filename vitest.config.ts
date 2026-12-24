import { configDefaults, defineConfig } from 'vitest/config'

// tests/neon talks to the live Neon branch: run it with `npm run test:neon`.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], exclude: [...configDefaults.exclude, 'tests/neon/**'] } })
