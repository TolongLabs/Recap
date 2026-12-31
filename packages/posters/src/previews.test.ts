import { readFileSync } from 'node:fs'
import { sample } from '@recap/core/sample'
import { expect, it } from 'vitest'
import { loadFonts } from './node.mjs'
import { stamp } from './stamp.mjs'

it('the preview images match the sample posters (run bun run previews)', () => {
  loadFonts()
  const saved = readFileSync(new URL('../../../frontend/public/previews/stamp.txt', import.meta.url), 'utf8')
  expect(saved.trim()).toBe(stamp(sample))
}, 30000)
