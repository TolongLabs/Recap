import type { PosterId, Recap } from '@recap/core'
import type { Action, Source, State } from '../state'
import { Button, ChoiceGroup, PosterChoice, SourceTabs } from '../ui'
import { AskAgent, CopyAction } from './AskAgent'
import { CommandSource } from './CommandSource'
import { TypeSource } from './TypeSource'
import { UsernameSource } from './UsernameSource'

type Props = {
  state: State
  send(action: Action): void
  phone: boolean
  github: boolean
  onReady(recap: Recap, typed?: boolean): void
}
export function ChooseStep({ state, send, phone, github, onReady }: Props) {
  const { poster, source, error } = state
  const building = poster === 'still-building'
  const options: { id: Source; label: string }[] = [
    { id: 'agent', label: 'Ask Agent' },
    { id: 'command', label: 'Command' }
  ]
  if (!building) options.push({ id: 'type', label: 'Type' })
  else if (github) options.unshift({ id: 'username', label: 'Username' })
  const select = (to: PosterId) => {
    if (poster === to) return
    send({ type: 'poster', to })
    if (to === 'still-building' && github) send({ type: 'source', to: 'username' })
  }
  const props = { poster, template: state.template[poster] }
  const computer = phone && (building ? !github : source !== 'type')
  const username = building && github && (phone || source === 'username')
  return (
    <>
      {!phone && (
        <>
          <ChoiceGroup aria-label="Poster" className="grid grid-cols-2 gap-3">
            <PosterChoice
              poster="one-last-run"
              title="One Last Run"
              note="Your coding agents"
              image="/previews/one-last-run.webp"
              selected={!building}
              onSelect={() => select('one-last-run')}
            />
            <PosterChoice
              poster="still-building"
              title="Still Building"
              note="Your GitHub year"
              image="/previews/still-building.webp"
              selected={building}
              onSelect={() => select('still-building')}
            />
          </ChoiceGroup>
          <h3>Get Your Numbers</h3>
          <SourceTabs
            options={options}
            value={username ? 'username' : source}
            onChange={(to) => send({ type: 'source', to })}
          />
        </>
      )}
      {computer ? (
        <>
          <p>
            {building
              ? 'Open this site on your computer to ask your agent or run the command.'
              : 'Your agent logs live there, so a phone cannot count them. Send yourself the link.'}
          </p>
          <footer>
            <CopyAction label="Copy Link" text={window.location.href} />
            {!building && (
              <Button variant="secondary" onClick={() => send({ type: 'source', to: 'type' })}>
                Type My Numbers
              </Button>
            )}
          </footer>
        </>
      ) : username ? (
        <>
          {phone && <p>Your GitHub year. All it needs is a username.</p>}
          <UsernameSource
            phone={phone}
            message={error?.where === 'username' ? error.message : undefined}
            onError={(message) => send({ type: 'error', error: { where: 'username', message } })}
            onReady={onReady}
          />
        </>
      ) : !building && source === 'type' ? (
        <TypeSource onReady={(recap) => onReady(recap, true)} />
      ) : source === 'command' ? (
        <CommandSource
          key={poster}
          {...props}
          message={error?.where === 'file' ? error.message : undefined}
          onError={(message) => send({ type: 'error', error: { where: 'file', message } })}
          onReady={onReady}
        />
      ) : (
        <AskAgent {...props} />
      )}
      {phone && (
        <Button
          variant="quiet"
          className="panel-switch"
          onClick={() => select(building ? 'one-last-run' : 'still-building')}
        >
          Switch to {building ? 'One Last Run' : 'Still Building'}
        </Button>
      )}
    </>
  )
}
