import { TEMPLATES, type Recap } from '@recap/core'

const reasons: Record<string, string> = {
  'pilot-status': 'Needs model, cost, subagent and habit counts from Ask Agent or Command.',
  'night-radar': 'Needs hourly activity and all-nighter counts from Ask Agent or Command.',
  'terrain-ahead': 'Needs daily token counts from Ask Agent or Command.',
  'voice-recorder': 'Needs your prompt history from Ask Agent or Command.',
  'token-invaders': 'Needs tokens by agent, your best day or daily counts, and your streak.',
  'facts-label': 'Needs your GitHub languages.',
  blueprint: 'Needs GitHub languages, tools, activity breakdown and self-merge rate.',
  'flip-board': 'Needs GitHub languages, tools, median merge time and peak hour.',
  'stack-map': 'Needs your GitHub languages and tools.',
  pentagon: 'Needs your GitHub languages, tools and activity breakdown.'
}

export function lockReason(id: string, recap: Recap): string | null {
  const template = TEMPLATES.find((item) => item.id === id)
  if (!template) return 'This template is unavailable.'
  return template.ready(recap) ? null : (reasons[id] ?? 'Needs more activity data.')
}
