import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { recapSchema, type Recap } from '@recap/core'
import { main } from './main.ts'

let folder: string
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'recap-test-'))
})
afterEach(async () => {
  await rm(folder, { recursive: true, force: true })
})

const daily = [17, ...Array<number>(364).fill(0)]
const agents = {
  daily,
  tokens: 17,
  costUsd: null,
  subagents: null,
  bestDay: null,
  byAgent: [{ name: 'Test Agent', tokens: 17 }],
  byModel: [],
  missingMonths: [2, 3]
}
const habits = {
  prompts: 2,
  streakDays: 1,
  allNighters: null,
  ultrathink: null,
  please: null,
  usageChecks: null,
  hourByMonth: null,
  words: null
}
const github = {
  total: 17,
  daily,
  commits: 12,
  pullRequests: 1,
  issues: 1,
  private: 3,
  publicRepos: 2,
  privateRepos: 1,
  selfMerged: null,
  peakHour: null,
  medianMergeMinutes: null,
  shape: null,
  languages: [{ name: 'TypeScript', share: 1 }],
  tools: [],
  partial: false
}
const png = Uint8Array.of(137, 80, 78, 71)
type IO = NonNullable<Parameters<typeof main>[1]>

function setup() {
  const io = {
    agents: vi.fn<IO['agents']>().mockResolvedValue(agents),
    habits: vi.fn<IO['habits']>().mockResolvedValue(habits),
    github: vi.fn<IO['github']>().mockImplementation(async (login, year, tz, query) => {
      const envelope = await query('query Example', { login, year, tz })
      expect(envelope).toEqual({ data: { repository: 'hidden-project' } })
      return { person: { name: 'Fiction', avatar: null }, github }
    }),
    execute: vi
      .fn<IO['execute']>()
      .mockResolvedValueOnce('example-user\n')
      .mockResolvedValueOnce('{"data":{"repository":"hidden-project"}}'),
    render: vi.fn<IO['render']>().mockResolvedValue(png),
    showImage: vi.fn<IO['showImage']>().mockResolvedValue(undefined),
    print: vi.fn<IO['print']>(),
    warn: vi.fn<IO['warn']>()
  }
  return { io, run: (...args: string[]) => main(['--out', folder, ...args], io) }
}

it('uses the defaults and opens the exact file it saved', async () => {
  const { io, run } = setup()
  expect(await run()).toBe(0)
  expect(io.agents).toHaveBeenCalledWith(2026)
  expect(io.habits).toHaveBeenCalledWith(2026, daily)
  expect(io.execute).not.toHaveBeenCalled()
  const json = join(folder, 'recap.json')
  const image = join(folder, 'recap-one-last-run.png')
  const recap = recapSchema.parse(JSON.parse(await readFile(json, 'utf8')))
  expect(recap).toMatchObject({ sample: false, agents, habits, github: null })
  expect(io.render).toHaveBeenCalledWith(recap, 'token-invaders')
  expect(await readFile(image)).toEqual(Buffer.from(png))
  expect(io.showImage).toHaveBeenCalledWith(image)
  const output = io.print.mock.calls[0]?.[0]
  for (const text of ['(17)', 'No logs found for February, March', json, image]) expect(output).toContain(text)
})

it('reserves pairs exclusively even for concurrent calls and one-sided collisions', async () => {
  const { io, run } = setup()
  await writeFile(join(folder, 'recap.json'), 'keep')
  await writeFile(join(folder, 'recap-one-last-run-1.png'), 'keep')
  expect(await Promise.all([run('--no-open'), run('--no-open')])).toEqual([0, 0])
  expect(io.showImage).not.toHaveBeenCalled()
  for (const path of ['recap.json', 'recap-one-last-run-1.png']) {
    expect(await readFile(join(folder, path), 'utf8')).toBe('keep')
  }
  expect((await readdir(folder)).sort()).toEqual([
    'recap-2.json',
    'recap-3.json',
    'recap-one-last-run-1.png',
    'recap-one-last-run-2.png',
    'recap-one-last-run-3.png',
    'recap.json'
  ])
})

it('passes GraphQL as JSON on stdin and prints only the saved recap', async () => {
  const { io, run } = setup()
  expect(await run('--poster', 'still-building', '--year', '2025', '--name', '  River  ', '--json')).toBe(0)
  expect(io.agents).not.toHaveBeenCalled()
  expect(io.execute).toHaveBeenNthCalledWith(1, 'gh', ['api', 'user', '--jq', '.login'])
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  expect(io.execute).toHaveBeenNthCalledWith(
    2,
    'gh',
    ['api', 'graphql', '--input', '-'],
    JSON.stringify({ query: 'query Example', variables: { login: 'example-user', year: 2025, tz } })
  )
  const json = await readFile(join(folder, 'recap.json'), 'utf8')
  expect(io.print.mock.calls).toEqual([[json.trimEnd()]])
  expect(json).not.toContain('hidden-project')
  const recap: Recap = recapSchema.parse(JSON.parse(json))
  expect(recap).toMatchObject({ person: { name: 'River' }, period: { year: 2025 }, github, agents: null, habits: null })
  expect(io.render).toHaveBeenCalledWith(recap, 'facts-label')
  expect(io.showImage).not.toHaveBeenCalled()
})

it('rejects invalid arguments before reading activity', async () => {
  const { io, run } = setup()
  for (const args of [
    ['--poster', 'unknown'],
    ['--template', 'facts-label'],
    ['--year', '2026x'],
    ['--year', '2101'],
    ['--name', ' '],
    ['--name', 'x'.repeat(41)],
    ['--out', 'other'],
    ['--unknown'],
    ['--name']
  ]) {
    expect(await run(...args)).toBe(1)
  }
  expect(io.agents).not.toHaveBeenCalled()
  expect(io.execute).not.toHaveBeenCalled()
  expect(io.print).not.toHaveBeenCalled()
})

it('rejects locked templates and untrusted fields before rendering', async () => {
  const { io, run } = setup()
  expect(await run('--template', 'night-radar')).toBe(1)
  const unsafe = { ...agents, prompt: 'hidden-project' }
  io.agents.mockResolvedValueOnce(unsafe)
  expect(await run()).toBe(1)
  expect(io.render).not.toHaveBeenCalled()
  expect(JSON.stringify(io.warn.mock.calls)).not.toContain('hidden-project')
  expect(await readdir(folder)).toEqual([])
})

it('keeps process errors private and gives gh installation instructions', async () => {
  const { io, run } = setup()
  io.execute.mockReset().mockRejectedValue(new Error('hidden-project'))
  expect(await run('--poster', 'still-building', '--json')).toBe(1)
  expect(io.warn).toHaveBeenCalledWith(expect.stringContaining('https://cli.github.com/'))
  expect(io.github).not.toHaveBeenCalled()
  expect(io.print).not.toHaveBeenCalled()
  expect(JSON.stringify(io.warn.mock.calls)).not.toContain('hidden-project')
})
