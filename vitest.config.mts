import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['{frontend,server,packages,scripts}/**/*.test.{ts,tsx}'] }
})
