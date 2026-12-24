import { defineConfig } from 'vitest/config'

/** Live tests against the Neon branch in .env.local. They create data under random user ids and delete it afterwards. */
export default defineConfig({ test: { include: ['tests/neon/**/*.test.ts'], setupFiles: ['tests/neon/env.ts'], testTimeout: 30_000, hookTimeout: 30_000 } })
