import { constants } from 'node:fs'
import { lstat, open, readdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import type { Recap } from '@recap/core'

type Row = Record<string, unknown>
const object = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value)
const claudeHome = () => resolve(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'))
const codexHome = () => resolve(process.env.CODEX_HOME || join(homedir(), '.codex'))

// Check override ancestors too. Directory enumeration below skips links at every level.
async function directory(path: string): Promise<boolean> {
  const parent = dirname(path)
  if (parent !== path && !(await directory(parent))) return false
  return lstat(path).then(
    (stat) => stat.isDirectory(),
    () => false
  )
}

async function scan(path: string, visit: (row: Row) => boolean | void): Promise<boolean> {
  const stat = await lstat(path).catch(() => null)
  if (!stat?.isFile()) return false
  const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0)).catch(() => null)
  if (!file) return false
  try {
    const lines = createInterface({ input: file.createReadStream({ autoClose: false }), crlfDelay: Infinity })
    for await (const line of lines) {
      let row: unknown
      try {
        row = JSON.parse(line)
      } catch {
        continue
      }
      if (object(row) && visit(row)) break
    }
    return true
  } catch {
    throw new Error('Could not read local activity.')
  } finally {
    await file.close()
  }
}

function localDate(row: Row): Date {
  if (typeof row.ts === 'number') return new Date(row.ts * 1000)
  if (typeof row.timestamp === 'number') return new Date(row.timestamp)
  if (typeof row.timestamp === 'string' && /^\d{4}-\d\d-\d\dT/.test(row.timestamp)) return new Date(row.timestamp)
  return new Date(NaN)
}

export async function countSubagents(year: number): Promise<number | null> {
  const ids = new Set<string>()
  let found = false

  async function claude(path: string, subagents = false): Promise<void> {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const child = join(path, entry.name)
      if (entry.isDirectory()) await claude(child, entry.name === 'subagents')
      if (!subagents && entry.isFile() && entry.name.endsWith('.jsonl')) found = true
      if (subagents && entry.isFile() && /^agent-.+\.jsonl$/.test(entry.name)) {
        const read = await scan(child, (row) => {
          if (localDate(row).getFullYear() !== year) return
          ids.add('claude:' + entry.name.slice(6, -6))
          return true
        })
        found ||= read
      }
    }
  }

  async function codex(path: string, depth = 0): Promise<void> {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const child = join(path, entry.name)
      if (depth < 2 && entry.isDirectory() && /^\d{2}$/.test(entry.name)) await codex(child, depth + 1)
      if (depth === 2 && entry.isFile() && /^rollout.*\.jsonl$/.test(entry.name)) {
        const read = await scan(child, (row) => {
          if (row.type !== 'session_meta' || !object(row.payload)) return
          const { id, source } = row.payload
          if (typeof id !== 'string' || !id || !source) return
          if (!object(source) || !source.subagent) return true
          const date = localDate(row.timestamp === undefined && row.ts === undefined ? row.payload : row)
          if (!Number.isFinite(date.getTime())) return
          if (date.getFullYear() === year) ids.add('codex:' + id)
          return true
        })
        found ||= read
      }
    }
  }

  const projects = join(claudeHome(), 'projects')
  const sessions = join(codexHome(), 'sessions', String(year))
  if (await directory(projects)) await claude(projects)
  if (await directory(sessions)) await codex(sessions)
  return found ? ids.size : null
}

const vocabulary = ['fix', 'why', 'again', 'please', '/usage', 'ultrathink', 'thank you', 'sorry']
const patterns = vocabulary.map((word) =>
  word === '/usage' ? /^\s*\/usage(?:\s|$)/ : new RegExp('\\b' + word.replace(' ', '\\s+') + '\\b', 'i')
)
const zeros = (length: number) => Array.from({ length }, () => 0)

export async function readHabits(year: number, daily: number[]): Promise<NonNullable<Recap['habits']>> {
  let streakDays = 0
  let run = 0
  for (const tokens of daily) {
    run = tokens > 0 ? run + 1 : 0
    streakDays = Math.max(streakDays, run)
  }

  const hourByMonth = Array.from({ length: 12 }, () => zeros(24))
  const nights = new Map<number, Set<number>>()
  const words = vocabulary.map((word) => ({ word, total: 0, weekly: zeros(53) }))
  let prompts = 0
  let found = false
  for (const [home, field] of [
    [claudeHome(), 'display'],
    [codexHome(), 'text']
  ] as const) {
    if (!(await directory(home))) continue
    const read = await scan(join(home, 'history.jsonl'), (row) => {
      const text = row[field]
      const date = localDate(row)
      if (typeof text !== 'string' || !text.trim() || date.getFullYear() !== year) return
      const month = date.getMonth()
      const hour = date.getHours()
      // Calendar arithmetic avoids losing a day when clocks advance.
      const day = (Date.UTC(year, month, date.getDate()) - Date.UTC(year, 0, 1)) / 86400000
      const week = Math.floor(day / 7)
      prompts++
      const hours = hourByMonth[month]
      if (hours) hours[hour] = (hours[hour] ?? 0) + 1
      if (hour < 6) {
        const seen = nights.get(day) ?? new Set<number>()
        seen.add(hour)
        nights.set(day, seen)
      }
      for (const [i, item] of words.entries()) {
        if (patterns[i]?.test(text)) {
          item.total++
          item.weekly[week] = (item.weekly[week] ?? 0) + 1
        }
      }
    })
    found ||= read
  }
  const total = (word: string) => words.find((item) => item.word === word)?.total ?? 0
  return {
    streakDays,
    prompts: found ? prompts : null,
    please: found ? total('please') : null,
    ultrathink: found ? total('ultrathink') : null,
    usageChecks: found ? total('/usage') : null,
    allNighters: found ? [...nights.values()].filter((hours) => hours.size === 6).length : null,
    hourByMonth: found ? hourByMonth : null,
    words: found ? words : null
  }
}
