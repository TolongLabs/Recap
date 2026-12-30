import type { Recap } from '@recap/core'

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const HABITS = [
  ['prompts', 'Prompts'],
  ['streakDays', 'Day streak'],
  ['allNighters', 'All-nighters'],
  ['please', 'Prompts with "please"'],
  ['ultrathink', 'Prompts with "ultrathink"'],
  ['usageChecks', '/usage checks']
] as const

/** The figures a person can check at a glance. recap.json holds the exact ones. */
export function summary({ agents, habits, github, period }: Recap): string[] {
  const lines: string[] = []
  const add = (label: string, value: string) => lines.push(`  ${label.padEnd(28)}${value}`)
  const top = (title: string, items: { name: string; tokens: number }[]) => {
    if (!items.length) return
    lines.push('', title)
    for (const { name, tokens } of items.slice(0, 5)) add(name, compact.format(tokens))
    if (items.length > 5) lines.push(`  and ${items.length - 5} more`)
  }

  if (agents) {
    lines.push('Coding agents')
    add('Tokens', `${compact.format(agents.tokens)} (${whole.format(agents.tokens)})`)
    if (agents.costUsd !== null) add('Estimated API cost', `$${whole.format(agents.costUsd)}`)
    if (agents.bestDay) add('Best day', `${agents.bestDay.date}, ${compact.format(agents.bestDay.tokens)}`)
    if (agents.subagents !== null) add('Subagents', whole.format(agents.subagents))
  }
  if (habits) {
    for (const [key, label] of HABITS) {
      const value = habits[key]
      if (value !== null) add(label, whole.format(value))
    }
  }
  if (agents) {
    top('By agent', agents.byAgent)
    top('By model', agents.byModel)
    const months = agents.missingMonths.map((month) =>
      new Date(Date.UTC(period.year, month - 1)).toLocaleString('en', { month: 'long', timeZone: 'UTC' })
    )
    lines.push(
      '',
      months.length
        ? `No logs found for ${months.join(', ')}. If you used agents then, your real total is higher.`
        : 'Every month so far has logs. Agents clear old sessions, so your real total may still be higher.'
    )
  }
  if (github) {
    lines.push('GitHub')
    add('Contributions', whole.format(github.total))
    add('Commits', whole.format(github.commits))
    add('Pull requests', whole.format(github.pullRequests))
    add('Issues', whole.format(github.issues))
    add('Private work', whole.format(github.private))
    add('Public repositories', whole.format(github.publicRepos))
    if (github.privateRepos !== null) add('Private repositories', whole.format(github.privateRepos))
    for (const { name, share } of github.languages.slice(0, 5)) add(name, `${Math.round(share * 100)}% of commits`)
    if (github.partial) lines.push('  Counted from your 50 most active repositories.')
  }
  return lines
}
