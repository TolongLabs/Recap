import type { PosterId } from '@recap/core'

export type AgentId = 'claudecode' | 'codex' | 'antigravity' | 'grok' | 'opencode' | 'cursor' | 'githubcopilot' | 'any'

export function commandFor(poster: PosterId, template: string): string {
  return `npx --yes https://recap.tolonglabs.workers.dev/cli.tgz --poster ${poster} --template ${template}`
}

export function promptFor(_agent: AgentId, poster: PosterId, template: string): string {
  return `Make my 2026 coding recap poster.

1. Run: ${commandFor(poster, template)}
2. It reads my local agent logs and uploads nothing.
3. Show me the numbers it found, and any months with missing logs.
4. Open the PNG and tell me where it is saved.

Do not change any other files.`
}
