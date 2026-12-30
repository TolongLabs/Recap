import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import type { Recap } from '@recap/core'
import { countSubagents } from '../habits/index.ts'
import { modelName } from './names.ts'

type Agents = NonNullable<Recap['agents']>
const names = new Map([
  ['claude', 'Claude Code'],
  ['claude-code', 'Claude Code'],
  ['codex', 'Codex'],
  ['gemini', 'Gemini CLI'],
  ['gemini-cli', 'Gemini CLI'],
  ['opencode', 'OpenCode'],
  ['antigravity', 'Antigravity'],
  ['grok', 'Grok Build'],
  ['grok-build', 'Grok Build'],
  ['cursor', 'Cursor'],
  ['copilot', 'GitHub Copilot'],
  ['amp', 'Amp'],
  ['pi', 'Pi']
])

function check(condition: unknown): asserts condition {
  if (!condition) throw new Error('Incomplete usage report.')
}

function record(value: unknown): Record<string, unknown> {
  check(value !== null && typeof value === 'object' && !Array.isArray(value))
  return value as Record<string, unknown>
}

function list(value: unknown): unknown[] {
  check(Array.isArray(value) && value.length > 0)
  return value
}

function count(value: unknown): number {
  check(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
  return value
}

function family(name: string): Agents['byModel'][number]['family'] {
  if (/^claude/i.test(name)) return 'claude'
  if (/^(gpt|o[134]|codex)/i.test(name)) return 'gpt'
  if (/^gemini/i.test(name)) return 'gemini'
  return 'other'
}

function sorted(totals: Map<string, number>) {
  return Array.from(totals, ([name, tokens]) => ({ name, tokens })).sort((a, b) => b.tokens - a.tokens)
}

function summarize(year: number, input: unknown): Agents {
  const report = record(input)
  const tokens = count(record(report.totals).totalTokens)
  check(tokens > 0)
  const start = Date.UTC(year, 0, 1)
  const daily = Array.from({ length: (Date.UTC(year + 1, 0, 1) - start) / 86400000 }, () => 0)
  const agents = new Map<string, number>()
  const models = new Map<string, number>()
  const families = new Map<string, ReturnType<typeof family>>()
  const logged = new Set<number>()
  const periods = new Set<string>()
  let costUsd: number | null = 0
  let combined = 0
  for (const value of list(report.daily)) {
    const row = record(value)
    const date = row.period
    check(typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) && !periods.has(date))
    const time = new Date(date)
    check(time.getUTCFullYear() === year && time.toISOString().slice(0, 10) === date)
    periods.add(date)
    logged.add(time.getUTCMonth() + 1)
    const amount = count(row.totalTokens)
    daily[(time.getTime() - start) / 86400000] = amount
    combined += amount
    if (row.totalCost == null) costUsd = null
    else {
      check(typeof row.totalCost === 'number' && row.totalCost >= 0 && Number.isFinite(row.totalCost))
      if (costUsd !== null) costUsd += row.totalCost
    }

    const expected = new Set(list(record(row.metadata).agents))
    let subtotal = 0
    for (const entry of list(row.agents)) {
      const agent = record(entry)
      check(typeof agent.agent === 'string' && agent.agent.trim() && expected.delete(agent.agent))
      const name = names.get(agent.agent.toLowerCase()) ?? 'Other Agents'
      const amount = count(agent.totalTokens)
      subtotal += amount
      agents.set(name, (agents.get(name) ?? 0) + amount)
    }
    check(expected.size === 0 && subtotal === amount)

    for (const entry of list(row.modelBreakdowns)) {
      const model = record(entry)
      const name = model.modelName
      check(typeof name === 'string' && name.trim())
      const total =
        count(model.inputTokens) +
        count(model.outputTokens) +
        count(model.cacheCreationTokens) +
        count(model.cacheReadTokens)
      if (/^[a-z0-9][a-z0-9._-]{0,39}$/i.test(name) && !name.includes('..')) {
        const shown = modelName(name)
        models.set(shown, count((models.get(shown) ?? 0) + total))
        families.set(shown, family(name))
      }
    }
  }
  check(combined === tokens && (costUsd === null || Number.isFinite(costUsd)) && models.size <= 200)
  const now = new Date()
  const months = year < now.getFullYear() ? 12 : year === now.getFullYear() ? now.getMonth() + 1 : 0
  const peak = Math.max(...daily)
  return {
    tokens,
    costUsd,
    daily,
    subagents: null,
    bestDay: { date: new Date(start + daily.indexOf(peak) * 86400000).toISOString().slice(0, 10), tokens: peak },
    byAgent: sorted(agents),
    byModel: sorted(models).map((model) => ({ ...model, family: families.get(model.name) ?? 'other' })),
    missingMonths: Array.from({ length: months }, (_, i) => i + 1).filter((month) => !logged.has(month))
  }
}

export async function readAgents(year: number): Promise<NonNullable<Recap['agents']>> {
  try {
    check(Number.isInteger(year) && year >= 2020 && year <= 2100)
    const cli = createRequire(import.meta.url).resolve('ccusage/src/cli.js')
    const args = [
      cli,
      'daily',
      '--json',
      '--offline',
      '--by-agent',
      '--timezone',
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      '--since',
      year + '0101',
      '--until',
      year + '1231'
    ]
    const json = await new Promise<string>((resolve, reject) => {
      execFile(
        process.execPath,
        args,
        { shell: false, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
        (error, stdout) => (error ? reject(error) : resolve(stdout))
      )
    })
    const agents = summarize(year, JSON.parse(json))
    agents.subagents = await countSubagents(year)
    return agents
  } catch {
    throw new Error('Could not verify local agent usage for the selected year.')
  }
}
