import { recapSchema, type Recap } from '@recap/core'
import { sample } from '@recap/core/sample'
import { useState } from 'react'
import { Button, Field } from '../ui'
import { parseAmount } from './amounts'

const labels = {
  tokens: 'Agent Tokens',
  streak: 'Day Streak',
  agent: 'Main Agent',
  its: 'Its Tokens',
  date: 'Best Day',
  best: 'Tokens That Day'
}
type Values = Record<keyof typeof labels, string>
const examples: Values = {
  tokens: '12.6B',
  streak: '42',
  agent: 'Claude Code',
  its: '7.2B',
  date: '12 Dec',
  best: '210M'
}

function day(text: string) {
  const match = /^(\d{1,2})\s+([a-z]{3})(?:\s+2026)?$/i.exec(text.trim())
  if (!match) return text.trim()
  const month = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(match[2]!.toLowerCase()) + 1
  return `2026-${String(month).padStart(2, '0')}-${match[1]!.padStart(2, '0')}`
}

export function typedRecap(values: Values): Recap | null {
  const tokens = parseAmount(values.tokens)
  const its = parseAmount(values.its)
  const streakDays = parseAmount(values.streak)
  const date = day(values.date)
  if (tokens === null || its === null || its > tokens || streakDays === null || !date.startsWith('2026-')) return null
  const byAgent = [{ name: values.agent.trim(), tokens: its }]
  if (tokens > its) byAgent.push({ name: 'Other Agents', tokens: tokens - its })
  const result = recapSchema.safeParse({
    version: 1,
    sample: false,
    period: sample.period,
    person: { name: 'Yourname', avatar: null },
    github: null,
    agents: {
      tokens,
      byAgent,
      daily: null,
      costUsd: null,
      subagents: null,
      byModel: [],
      missingMonths: [],
      bestDay: { date, tokens: parseAmount(values.best) }
    },
    habits: {
      streakDays,
      prompts: null,
      allNighters: null,
      ultrathink: null,
      please: null,
      usageChecks: null,
      hourByMonth: null,
      words: null
    }
  })
  return result.success ? result.data : null
}

export function TypeSource({ onReady }: { onReady(recap: Recap): void }) {
  const [values, set] = useState<Values>({ tokens: '', streak: '', agent: '', its: '', date: '', best: '' })
  const [submitted, submit] = useState(false)
  const tokens = parseAmount(values.tokens)
  const its = parseAmount(values.its)
  const over = tokens !== null && its !== null && its > tokens
  const recap = typedRecap(values)
  function error(key: keyof Values) {
    if (key === 'its' && over) return 'Its Tokens cannot exceed Agent Tokens.'
    if (!submitted || recap) return
    const value = values[key]
    if (key === 'agent') return !value.trim() || value.trim().length > 40 ? 'Use 1 to 40 characters.' : undefined
    if (key === 'date')
      return !day(value).startsWith('2026-') || !recapSchema.shape.period.shape.from.safeParse(day(value)).success
        ? 'Use a date like 12 Dec.'
        : undefined
    const n = parseAmount(value)
    if (n === null) return 'Enter a whole count.'
    if (key === 'streak' && n > 366) return 'Use up to 366 days.'
  }
  const keys = Object.keys(labels) as (keyof Values)[]
  const firstError = over ? 'its' : keys.find((key) => error(key))
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault()
        submit(true)
        if (recap) onReady(recap)
      }}
    >
      <div className="panel-fields">
        {keys.map((key) => (
          <Field
            key={key}
            mono
            label={labels[key]}
            placeholder={examples[key]}
            value={values[key]}
            error={key === firstError ? error(key) : undefined}
            onChange={(value) => set({ ...values, [key]: value })}
          />
        ))}
      </div>
      <footer>
        <Button type="submit" disabled={over}>
          Pick a Template
        </Button>
      </footer>
    </form>
  )
}
