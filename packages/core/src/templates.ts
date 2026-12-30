import type { Recap } from './recap.ts'

export type PosterId = 'one-last-run' | 'still-building'

type Template = { id: string; poster: PosterId; name: string; ready: (recap: Recap) => boolean }

const has = (value: unknown): boolean =>
  value !== null && value !== undefined && !(Array.isArray(value) && value.length === 0)

// A template opens only when every figure it draws is real. A missing figure locks it; nothing is filled in.
export const TEMPLATES: readonly Template[] = [
  {
    id: 'pilot-status',
    poster: 'one-last-run',
    name: 'Pilot Status',
    ready: ({ agents, habits }) =>
      has(agents?.byModel) &&
      has(agents?.costUsd) &&
      has(agents?.subagents) &&
      has(habits?.hourByMonth) &&
      has(habits?.streakDays) &&
      has(habits?.allNighters) &&
      has(habits?.ultrathink) &&
      has(habits?.please) &&
      has(habits?.usageChecks)
  },
  {
    id: 'night-radar',
    poster: 'one-last-run',
    name: 'Night Radar',
    ready: ({ agents, habits }) => has(agents) && has(habits?.hourByMonth) && has(habits?.allNighters)
  },
  { id: 'terrain-ahead', poster: 'one-last-run', name: 'Terrain Ahead', ready: ({ agents }) => has(agents?.daily) },
  {
    id: 'voice-recorder',
    poster: 'one-last-run',
    name: 'Voice Recorder',
    ready: ({ agents, habits }) => has(agents) && has(habits?.words) && has(habits?.prompts)
  },
  {
    id: 'token-invaders',
    poster: 'one-last-run',
    name: 'Token Invaders',
    ready: ({ agents, habits }) =>
      has(agents?.byAgent) && (has(agents?.daily) || has(agents?.bestDay)) && has(habits?.streakDays)
  },
  { id: 'facts-label', poster: 'still-building', name: 'Facts Label', ready: ({ github }) => has(github?.languages) },
  {
    id: 'blueprint',
    poster: 'still-building',
    name: 'Blueprint',
    ready: ({ github }) => has(github?.shape) && has(github?.languages) && has(github?.tools) && has(github?.selfMerged)
  },
  {
    id: 'flip-board',
    poster: 'still-building',
    name: 'Flip Board',
    ready: ({ github }) =>
      has(github?.languages) && has(github?.tools) && has(github?.medianMergeMinutes) && has(github?.peakHour)
  },
  {
    id: 'stack-map',
    poster: 'still-building',
    name: 'Stack Map',
    ready: ({ github }) => has(github?.languages) && has(github?.tools)
  },
  {
    id: 'pentagon',
    poster: 'still-building',
    name: 'Pentagon',
    ready: ({ github }) => has(github?.shape) && has(github?.languages) && has(github?.tools)
  }
]

export const openTemplates = (recap: Recap): string[] =>
  TEMPLATES.filter((template) => template.ready(recap)).map((template) => template.id)
