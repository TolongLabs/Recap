import { openTemplates, recapSchema } from '@recap/core'
import { sample } from '@recap/core/sample'
import { expect, it, vi } from 'vitest'
import { commandUrl } from '../export/command'
import { formatAmount, parseAmount, shortAmount } from './amounts'
import { lookupUser } from './lookup'
import { promptFor } from './prompts'
import { readRecapFile } from './readFile'
import { typedRecap } from './TypeSource'

it.each([
  ['12.6B', 12600000000],
  ['640M', 640000000],
  ['8k', 8000],
  ['12,600,000,000', 12600000000],
  ['0', 0],
  ['1.001k', 1001]
] as const)('reads %s exactly', (text, n) => {
  expect(parseAmount(text)).toBe(n)
  expect(parseAmount(formatAmount(n))).toBe(n)
})
it.each(['', '12,60', '-2', '2.1', '1e9', '9007199254740992'])('rejects %s', (value) =>
  expect(parseAmount(value)).toBeNull()
)
it('shares the prompt across agents', () => {
  const expected = `Make my 2026 coding recap poster.

1. Run: npx --yes "${commandUrl}" --poster one-last-run --template token-invaders
2. It reads my local agent logs and uploads nothing.
3. Show me the numbers it found, and any months with missing logs.
4. Open the PNG and tell me where it is saved.

Do not change any other files.`
  for (const agent of [
    'claudecode',
    'codex',
    'antigravity',
    'grok',
    'opencode',
    'cursor',
    'githubcopilot',
    'any'
  ] as const)
    expect(promptFor(agent, 'one-last-run', 'token-invaders')).toBe(expected)
  expect(promptFor('any', 'still-building', 'facts-label')).toContain('--poster still-building --template facts-label')
})
it('names the first invalid field without its value', async () => {
  const data = { ...sample, agents: { ...sample.agents, tokens: 'secret', daily: [] } }
  const result = await readRecapFile(new File([JSON.stringify(data)], 'recap.json'))
  expect(result).toEqual({ message: 'Check the agents.tokens field in your recap file.' })
})
it('rejects oversized files before parsing', async () => {
  expect(await readRecapFile(new File([' '.repeat(1048577)], 'recap.json'))).toEqual({
    message: expect.stringContaining('1 MB')
  })
})
it('opens only Token Invaders for typed figures', () => {
  const values = { tokens: '12.6B', streak: '42', agent: 'Claude Code', its: '7.2B', date: '12 Dec', best: '210M' }
  const recap = recapSchema.parse(typedRecap(values))
  expect(recap.sample).toBe(false)
  expect(recap.agents?.bestDay).toEqual({ date: '2026-12-12', tokens: 210000000 })
  expect(recap.agents?.byAgent[1]).toEqual({ name: 'Other Agents', tokens: 5400000000 })
  expect(openTemplates(recap)).toEqual(['token-invaders'])
  expect(typedRecap({ ...values, its: '13B' })).toBeNull()
})

it('checks logins locally and only returns validated public data', async () => {
  const request = vi.spyOn(globalThis, 'fetch')
  const signal = new AbortController().signal
  try {
    expect(await lookupUser('bad--name', signal)).toHaveProperty('message')
    expect(request).not.toHaveBeenCalled()
    const data = { person: sample.person, github: sample.github }
    request.mockResolvedValueOnce(Response.json(data))
    expect(await lookupUser('yourname', signal)).toEqual(data)
    expect(request).toHaveBeenCalledWith(
      '/api/github/yourname?tz=' + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone),
      { signal }
    )
    for (const status of [400, 404, 429, 503]) {
      request.mockResolvedValueOnce(new Response('secret', { status }))
      const result = await lookupUser('yourname', signal)
      expect(result).toHaveProperty('message')
      expect(JSON.stringify(result)).not.toContain('secret')
    }
  } finally {
    request.mockRestore()
  }
})

it('shortens amounts for reading without a wrong unit', () => {
  expect([210_472_000, 12_600_000_000, 999_960_000, 640_000_000, 1500, 42].map(shortAmount)).toEqual([
    '210M',
    '12.6B',
    '1B',
    '640M',
    '1.5K',
    '42'
  ])
})
