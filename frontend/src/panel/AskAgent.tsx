import { useState } from 'react'
import type { PosterId } from '@recap/core'
import { AgentTile, Button, ChoiceGroup, CodeBox, Ramp } from '../ui'
import { radioProps } from '../ui/SourceTabs'
import { promptFor, type AgentId } from './prompts'

const agents: Record<AgentId, string> = {
  claudecode: 'Claude Code',
  codex: 'Codex',
  antigravity: 'Antigravity',
  grok: 'Grok Build',
  opencode: 'OpenCode',
  cursor: 'Cursor',
  githubcopilot: 'GitHub Copilot',
  any: 'Any Agent'
}

export function CopyAction({ text, label }: { text: string; label: string }) {
  const [status, set] = useState<'idle' | 'busy' | 'copied' | 'failed'>('idle')
  async function copy() {
    set('busy')
    try {
      await navigator.clipboard.writeText(text)
      set('copied')
    } catch {
      set('failed')
    }
  }
  return (
    <>
      {status === 'failed' && (
        <p role="alert">
          Copy failed. Select and copy the {label === 'Copy Link' ? 'address in your browser' : 'prompt'}.
        </p>
      )}
      <Button
        icon={status === 'copied' ? 'check' : 'copy'}
        busy={status === 'busy'}
        onClick={copy}
        onBlur={() => set('idle')}
      >
        <span aria-live="polite">{status === 'copied' ? 'Copied' : label}</span>
      </Button>
    </>
  )
}

export function AskAgent({ poster, template }: { poster: PosterId; template: string }) {
  const [id, set] = useState<AgentId>('claudecode')
  const text = promptFor(id, poster, template)
  return (
    <>
      <ChoiceGroup aria-label="Agents" className="panel-agents">
        {(Object.keys(agents) as AgentId[]).map((key) =>
          key === 'any' ? (
            <Button
              key={key}
              {...radioProps(id === key, () => set(key))}
              variant="quiet"
              className="ui-choice bg-well"
              title={agents[key]}
              aria-label={agents[key]}
            >
              <Ramp />
            </Button>
          ) : (
            <AgentTile key={key} selected={id === key} name={agents[key]} mark={key} onSelect={() => set(key)} />
          )
        )}
      </ChoiceGroup>
      <CodeBox kind="prompt" title={`Prompt for ${agents[id]}`} text={text} />
      <footer>
        <CopyAction key={id} label="Copy Prompt" text={text} />
      </footer>
    </>
  )
}
