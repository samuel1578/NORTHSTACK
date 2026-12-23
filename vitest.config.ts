import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      // `server-only` throws outside a React Server build, so tests swap in an empty module.
      { find: 'server-only', replacement: path('./tests/stubs/server-only.ts') },
      { find: /^@\//, replacement: path('./') },
    ],
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
})
