import { afterEach, expect, it, vi } from 'vitest'
import { readAgents } from './index.ts'

const { resolve, execute } = vi.hoisted(() => ({
  resolve: vi.fn(() => 'C:\\fake folder\\cli.js'),
  execute: vi.fn()
}))
vi.mock('node:module', () => ({ createRequire: () => ({ resolve }) }))
vi.mock('node:child_process', () => ({ execFile: execute }))
vi.mock('../habits/index.ts', () => ({ countSubagents: async () => 3 }))

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

const model = (modelName: string) => ({
  modelName,
  inputTokens: 1,
  outputTokens: 2,
  cacheCreationTokens: 3,
  cacheReadTokens: 4
})
const day = {
  period: '2024-02-29',
  totalCost: 0.25,
  totalTokens: 30,
  metadata: { agents: ['claude', 'codex'] },
  agents: [
    { agent: 'claude', totalTokens: 12 },
    { agent: 'codex', totalTokens: 18 }
  ],
  modelBreakdowns: [model('claude-opus'), model('gpt-6.2'), model('gemini-4')]
}

function respond(data: unknown, error: Error | null = null) {
  execute.mockImplementationOnce(
    (_file: string, _args: string[], _options: unknown, done: (error: Error | null, stdout: string) => void) =>
      done(error, JSON.stringify(data))
  )
}

it('requests offline local days and sums each report across leap day', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2024, 4, 1))
  respond({ daily: [day, { ...day, period: '2024-03-01' }], totals: { totalTokens: 60 } })
  const result = await readAgents(2024)
  expect(resolve).toHaveBeenCalledWith('ccusage/src/cli.js')
  expect(execute).toHaveBeenCalledWith(
    process.execPath,
    [
      'C:\\fake folder\\cli.js',
      'daily',
      '--json',
      '--offline',
      '--by-agent',
      '--timezone',
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      '--since',
      '20240101',
      '--until',
      '20241231'
    ],
    expect.objectContaining({ shell: false }),
    expect.any(Function)
  )
  const daily = Array.from({ length: 366 }, (_, i) => (i === 59 || i === 60 ? 30 : 0))
  expect(result).toEqual({
    daily,
    tokens: 60,
    costUsd: 0.5,
    subagents: 3,
    missingMonths: [1, 4, 5],
    bestDay: { date: '2024-02-29', tokens: 30 },
    byAgent: [
      { name: 'Codex', tokens: 36 },
      { name: 'Claude Code', tokens: 24 }
    ],
    byModel: [
      { name: 'claude-opus', family: 'claude', tokens: 20 },
      { name: 'gpt-6.2', family: 'gpt', tokens: 20 },
      { name: 'gemini-4', family: 'gemini', tokens: 20 }
    ]
  })
})

it('keeps paths out of names', async () => {
  const path = 'C:\\private\\marker'
  respond({
    daily: [
      {
        ...day,
        metadata: { agents: [path] },
        agents: [{ agent: path, totalTokens: 30 }],
        modelBreakdowns: [model(path), model('/home/marker'), model('safe-1')]
      }
    ],
    totals: { totalTokens: 30 }
  })
  const result = await readAgents(2024)
  expect(result.byModel).toEqual([{ name: 'safe-1', family: 'other', tokens: 10 }])
  expect(JSON.stringify(result)).not.toContain('marker')
})

it('rejects missing, empty, inconsistent or malformed data without leaking errors', async () => {
  for (const daily of [
    [],
    [null],
    [{ ...day, period: '2024-02-30' }],
    [{ ...day, agents: [] }],
    [{ ...day, modelBreakdowns: undefined }],
    [{ ...day, totalTokens: 29 }],
    [{ ...day, totalCost: -1 }]
  ]) {
    respond({ daily, totals: { totalTokens: 30 } })
    await expect(readAgents(2024)).rejects.toThrow('Could not verify')
  }
  respond({ daily: [day], totals: { totalTokens: 31 } })
  await expect(readAgents(2024)).rejects.toThrow('Could not verify')
  respond(null, new Error('private marker'))
  await expect(readAgents(2024)).rejects.toThrow(/^Could not verify local agent usage for the selected year\.$/)
})

it('keeps verified counts when one day has no price', async () => {
  respond({ daily: [day, { ...day, period: '2024-03-01', totalCost: null }], totals: { totalTokens: 60 } })
  const result = await readAgents(2024)
  expect(result.tokens).toBe(60)
  expect(result.costUsd).toBeNull()
})
