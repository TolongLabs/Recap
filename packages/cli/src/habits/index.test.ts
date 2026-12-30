import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { countSubagents, readHabits } from './index.ts'

let root: string
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'recap-'))
  vi.stubEnv('CLAUDE_CONFIG_DIR', join(root, 'claude'))
  vi.stubEnv('CODEX_HOME', join(root, 'codex'))
})
afterEach(async () => {
  vi.unstubAllEnvs()
  await rm(root, { recursive: true, force: true })
})

async function log(path: string, ...rows: unknown[]) {
  const file = join(root, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, rows.map((row) => (typeof row === 'string' ? row : JSON.stringify(row))).join('\r\n'))
  return file
}

const stamp = (hour: number) => new Date(2024, 1, 29, hour).getTime()

it('combines local hours, counts matching prompts once and drops all text', async () => {
  await log(
    'claude/history.jsonl',
    'broken marker',
    null,
    {
      timestamp: stamp(0),
      display: 'Please PLEASE fix! WHY again? thank you. Sorry, ULTRATHINK marker',
      project: 'C:\\work'
    },
    { timestamp: stamp(1), display: '/usage details' },
    { timestamp: stamp(2), display: 'pleased fixes ultrathinking /usage' },
    { timestamp: new Date(2023, 11, 31, 23).getTime(), display: 'please' }
  )
  await log(
    'codex/history.jsonl',
    { ts: stamp(3) / 1000, text: '/usage' },
    { ts: stamp(4) / 1000, text: '/usageMore' },
    { ts: stamp(5) / 1000, text: 'thank   you', cwd: '/work' },
    { ts: new Date(2024, 11, 31, 23).getTime() / 1000, text: 'fix' },
    { ts: 'bad', text: 'please' }
  )
  const result = await readHabits(2024, [1, 0, 2, 3, 4, 0, 5])
  expect(result).toMatchObject({ prompts: 7, please: 1, ultrathink: 1, usageChecks: 2, streakDays: 3, allNighters: 1 })
  expect(result.hourByMonth?.[1]?.slice(0, 6)).toEqual([1, 1, 1, 1, 1, 1])
  expect(result.hourByMonth?.[11]?.[23]).toBe(1)
  expect(result.words?.map(({ word, total, weekly }) => [word, total, weekly[8], weekly[52]])).toEqual([
    ['fix', 2, 1, 1],
    ['why', 1, 1, 0],
    ['again', 1, 1, 0],
    ['please', 1, 1, 0],
    ['/usage', 2, 2, 0],
    ['ultrathink', 1, 1, 0],
    ['thank you', 2, 2, 0],
    ['sorry', 1, 1, 0]
  ])
  expect(JSON.stringify(result)).not.toContain('marker')
})

it('distinguishes missing files from empty and broken ones', async () => {
  expect(await readHabits(2024, [1])).toEqual({
    streakDays: 1,
    prompts: null,
    please: null,
    ultrathink: null,
    usageChecks: null,
    allNighters: null,
    hourByMonth: null,
    words: null
  })
  expect(await countSubagents(2024)).toBeNull()
  await log('codex/history.jsonl')
  await log('claude/projects/p/subagents/agent-empty.jsonl', '{broken')
  expect(await countSubagents(2024)).toBe(0)
  expect(await readHabits(2024, [])).toMatchObject({ prompts: 0, please: 0, streakDays: 0, allNighters: 0 })
})

it('counts distinct sessions by provider and ignores links, parent sessions and other years', async () => {
  const timestamp = new Date(stamp(1)).toISOString()
  const row = { timestamp, sessionId: 'parent' }
  const folder = 'claude/projects/p/session/subagents/'
  const file = await log(folder + 'agent-a.jsonl', row, row)
  await log(folder + 'agent-b.jsonl', row)
  await log(folder + 'agent-c.jsonl', { timestamp: '2023-06-01T12:00:00Z' })
  await symlink(file, join(root, folder, 'agent-link.jsonl'))
  await symlink(join(root, 'claude/projects'), join(root, 'claude/projects/loop'), 'dir')
  await symlink(file, join(root, 'claude/history.jsonl'))
  expect((await readHabits(2024, [])).prompts).toBeNull()
  const meta = { timestamp, type: 'session_meta', payload: { id: 'a', source: { subagent: { thread_spawn: {} } } } }
  await log('codex/sessions/2024/02/29/rollout-a.jsonl', 'broken', meta, meta)
  await log('codex/sessions/2024/02/29/rollout-b.jsonl', { ...meta, payload: { id: 'b', source: 'cli' } })
  expect(await countSubagents(2024)).toBe(3)
})

it('uses calendar weeks and counts each local night hour only once', async () => {
  const hours = [0, 1, 1, 3, 4, 5]
  await log(
    'claude/history.jsonl',
    ...hours.map((hour) => ({
      timestamp: new Date(2024, 10, 3, hour).getTime(),
      display: 'why'
    })),
    { timestamp: new Date(2024, 2, 11, 0, 0).getTime(), display: 'fix' }
  )
  const result = await readHabits(2024, [0])
  expect(result.words?.find((item) => item.word === 'fix')?.weekly[10]).toBe(1)
  expect(result.allNighters).toBe(0)
  expect(result.hourByMonth?.[10]?.[1]).toBe(2)
})
