import { useState } from 'react'
import { recapSchema, type Recap } from '@recap/core'
import type { Action, State } from '../state'
import { Button, Field, MonthDots } from '../ui'
import { formatAmount, parseAmount } from './amounts'

type Props = { state: State; send(action: Action): void; original: Recap; onInvalid(invalid: boolean): void }
type Figure = { label: string; value: string; initial: string; apply: (draft: Recap, text: string) => void }

function figures({ poster, recap }: State, original: Recap) {
  const fields: Figure[] = []
  function count(
    label: string,
    value: number | null | undefined,
    initial: number | null | undefined,
    update: (draft: Recap, n: number) => void
  ) {
    if (value == null) return
    fields.push({
      label,
      value: formatAmount(value),
      initial: formatAmount(initial ?? value),
      apply: (draft, text) => update(draft, parseAmount(text) ?? -1)
    })
  }
  const { agents: a, habits: h, github: g } = recap
  if (poster === 'still-building' && g) {
    const labels = {
      total: 'Contributions',
      commits: 'Commits',
      pullRequests: 'Pull Requests',
      issues: 'Issues',
      private: 'Private Work',
      publicRepos: 'Public Repositories',
      privateRepos: 'Private Repositories'
    }
    for (const key of Object.keys(labels) as (keyof typeof labels)[]) {
      count(labels[key], g[key], original.github?.[key], (draft, n) => {
        draft.github![key] = n
      })
    }
  } else if (a) {
    count('Agent Tokens', a.tokens, original.agents?.tokens, (d, n) => {
      d.agents!.tokens = n
    })
    if (a.costUsd !== null)
      fields.push({
        label: 'Est. API Cost',
        value: '$' + a.costUsd.toLocaleString('en-US'),
        initial: '$' + original.agents?.costUsd?.toLocaleString('en-US'),
        apply: (d, text) => {
          const amount = text.trim().replace(/^\$/, '')
          d.agents!.costUsd = /^[\d,]+\.\d+$/.test(amount)
            ? Number(amount.replaceAll(',', ''))
            : (parseAmount(amount) ?? -1)
        }
      })
    const model = a.byModel[0]
    if (model)
      fields.push({
        label: 'Top Model',
        value: model.name,
        initial: original.agents?.byModel[0]?.name ?? model.name,
        apply: (d, text) => {
          d.agents!.byModel[0]!.name = text
        }
      })
    count('Day Streak', h?.streakDays, original.habits?.streakDays, (d, n) => {
      d.habits!.streakDays = n
    })
    count('All-Nighters', h?.allNighters, original.habits?.allNighters, (d, n) => {
      d.habits!.allNighters = n
    })
    count('Prompts', h?.prompts, original.habits?.prompts, (d, n) => {
      d.habits!.prompts = n
    })
    count('Prompts With “Please”', h?.please, original.habits?.please, (d, n) => {
      d.habits!.please = n
    })
    count('Subagents', a.subagents, original.agents?.subagents, (d, n) => {
      d.agents!.subagents = n
    })
    if (a.bestDay) {
      fields.push({
        label: 'Best Day',
        value: a.bestDay.date,
        initial: original.agents?.bestDay?.date ?? '',
        apply: (d, text) => {
          d.agents!.bestDay!.date = text
        }
      })
      count('Tokens That Day', a.bestDay.tokens, original.agents?.bestDay?.tokens, (d, n) => {
        d.agents!.bestDay!.tokens = n
      })
    }
  }
  return fields
}

export function NumbersStep({ state, send, original, onInvalid }: Props) {
  const [drafts, set] = useState<Record<string, { text: string; invalid: boolean }>>({})
  const missing = state.recap.agents?.missingMonths ?? []
  const months = missing.map((m) => new Intl.DateTimeFormat('en', { month: 'long' }).format(new Date(2026, m - 1, 1)))
  const invalid = Object.values(drafts).some((v) => v.invalid)
  function change(field: Figure, text: string) {
    const draft = structuredClone(state.recap)
    field.apply(draft, text)
    const result = recapSchema.safeParse(draft)
    const next = { ...drafts, [field.label]: { text, invalid: !result.success } }
    set(next)
    onInvalid(Object.values(next).some((v) => v.invalid))
    if (result.success) send({ type: 'recap', recap: result.data })
  }
  return (
    <>
      <div className="panel-fields">
        {figures(state, original).map((field) => {
          const draft = drafts[field.label]
          return (
            <Field
              key={field.label}
              label={field.label}
              mono
              value={draft?.text ?? field.value}
              onChange={(text) => change(field, text)}
              edited={field.initial !== field.value}
              error={draft?.invalid ? 'Check this value.' : undefined}
            />
          )
        })}
      </div>
      {state.poster === 'one-last-run' && (state.recap.agents?.daily || missing.length > 0) && (
        <>
          <p className="ui-label">Months Found in Your Logs</p>
          <MonthDots missing={missing} />
          {months.length > 0 && (
            <p className="ui-small text-secondary">
              No logs found for {new Intl.ListFormat('en').format(months)}. If you used agents then, your real total is
              higher.
            </p>
          )}
        </>
      )}
      {state.poster === 'still-building' && state.recap.github?.partial && (
        <p>Counted from your 50 most active repositories.</p>
      )}
      <footer>
        <Button disabled={invalid} onClick={() => send({ type: 'step', to: 'template' })}>
          Pick a Template
        </Button>
      </footer>
    </>
  )
}
