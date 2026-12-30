import { useState } from 'react'
import { TEMPLATES, type Recap } from '@recap/core'
import { canFinish, type Action, type State } from '../state'
import { Button, Field } from '../ui'
import { shortAmount } from './amounts'

const descriptions: Record<string, string> = {
  'token-invaders': 'Your tokens as an arcade wave. The more you used, the bigger the invasion.',
  'facts-label': 'Your GitHub year as a nutrition label, with your name in French.',
  'pilot-status': 'Your agents, models and habits on a cockpit display.',
  'night-radar': 'See when you used your agents, month by month.',
  'terrain-ahead': 'Your daily tokens across the year.',
  'voice-recorder': 'The words you used most in prompts.',
  blueprint: 'Your repositories, languages and tools in a blueprint.',
  'flip-board': 'Your GitHub activity on a departure board.',
  'stack-map': 'See which tools you used together.',
  pentagon: 'Five measures of your GitHub activity.'
}

function bestDay({ agents, period }: Recap) {
  if (!agents) return
  let best = agents.bestDay
  if (agents.daily) {
    const tokens = Math.max(...agents.daily)
    const date = new Date(Date.UTC(period.year, 0, agents.daily.indexOf(tokens) + 1))
    best = { tokens, date: date.toISOString().slice(0, 10) }
  }
  if (best)
    return (
      shortAmount(best.tokens) +
      ' on ' +
      new Date(best.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    )
}

function Summary({ state }: { state: State }) {
  const { agents, habits, github } = state.recap
  if (state.poster === 'still-building' && github)
    return (
      <>
        <dl>
          {Object.entries({
            Contributions: github.total,
            Commits: github.commits,
            'Pull Requests': github.pullRequests,
            Issues: github.issues,
            'Private Work': github.private
          }).map(([label, n]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n.toLocaleString('en-US')}</dd>
            </div>
          ))}
        </dl>
        {github.partial && <p>Counted from your 50 most active repositories.</p>}
      </>
    )
  if (!agents) return null
  const peak = Math.max(1, ...agents.byAgent.map((a) => a.tokens))
  const best = bestDay(state.recap)
  return (
    <>
      <p className="ui-label">Your Agents</p>
      <ul>
        {agents.byAgent.slice(0, 5).map(({ name, tokens }, i) => (
          <li key={i} className="grid grid-cols-[1fr_2fr_auto] items-center gap-2">
            <span className="truncate" title={name}>
              {name}
            </span>
            <span aria-hidden="true" className="panel-meter">
              <i style={{ width: `${(100 * tokens) / peak}%` }} />
            </span>
            <span>{shortAmount(tokens)}</span>
          </li>
        ))}
      </ul>
      {agents.byAgent.length > 5 && <p>And {agents.byAgent.length - 5} more agents</p>}
      <dl>
        {best && (
          <div>
            <dt>Best Day</dt>
            <dd>{best}</dd>
          </div>
        )}
        {habits?.streakDays != null && (
          <div>
            <dt>Streak</dt>
            <dd>{habits.streakDays} days</dd>
          </div>
        )}
        {habits?.allNighters != null && (
          <div>
            <dt>All-Nighters</dt>
            <dd>{habits.allNighters}</dd>
          </div>
        )}
      </dl>
    </>
  )
}

type Props = {
  state: State
  send(action: Action): void
  onFinish(): void
  onWarmFinish(): void
  onDownload(): void
  onViewCard(): void
}
export function TemplateStep({ state, send, onFinish, onWarmFinish, onDownload, onViewCard }: Props) {
  const id = state.template[state.poster]
  const [name, set] = useState(state.recap.person.name)
  const invalid = !name.trim() || name.trim().length > 40
  return (
    <>
      <div>
        <h3>{TEMPLATES.find((t) => t.id === id)?.name}</h3>
        <p className="text-secondary">{descriptions[id]}</p>
      </div>
      {id === 'facts-label' && (
        <Field
          label="Name on the Poster"
          value={name}
          error={invalid ? 'Use 1 to 40 characters.' : undefined}
          onChange={(value) => {
            set(value)
            if (value.trim() && value.trim().length <= 40)
              send({ type: 'recap', recap: { ...state.recap, person: { ...state.recap.person, name: value.trim() } } })
          }}
        />
      )}
      <div className="panel-summary ui-small">
        <Summary state={state} />
      </div>
      {state.error?.where === 'render' && <p role="alert">{state.error.message}</p>}
      <footer>
        {state.finish === 'closed' && !invalid ? (
          <div className="flex gap-3">
            <Button className="grow" icon="download" onClick={onDownload}>
              Download PNG
            </Button>
            <Button variant="secondary" onClick={onViewCard}>
              View Card
            </Button>
          </div>
        ) : (
          <Button
            onClick={onFinish}
            onFocus={onWarmFinish}
            onPointerEnter={onWarmFinish}
            disabled={!canFinish(state) || invalid}
            busy={state.finish === 'rendering'}
          >
            Finish Poster
          </Button>
        )}
      </footer>
    </>
  )
}
