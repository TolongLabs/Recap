import { expect, it } from 'vitest'
import { modelName } from './names.ts'

it.each([
  ['claude-opus-5-5', 'Opus 5.5'],
  ['claude-haiku-4-5-20251001', 'Haiku 4.5'],
  ['claude-3-5-sonnet-20241022', '3.5 Sonnet'],
  ['gpt-6.2-sol', 'GPT-6.2 Sol'],
  ['gemini-4-hydrogen', 'Gemini 4 Hydrogen'],
  ['crux-alpha-free', 'Crux Alpha Free'],
  ['o3', 'O3']
])('%s reads as %s', (id, name) => expect(modelName(id)).toBe(name))
