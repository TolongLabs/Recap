import { sample } from '@recap/core/sample'
import { createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { initialState, type State } from '../state'
import { lockReason } from './locks'
import { Stage } from './Stage'

const missing = { ...sample, agents: null, habits: null, github: null }

it.each([
  ['pilot-status', 'subagent'],
  ['night-radar', 'hourly'],
  ['terrain-ahead', 'daily'],
  ['voice-recorder', 'prompt history'],
  ['token-invaders', 'streak'],
  ['facts-label', 'languages'],
  ['blueprint', 'self-merge'],
  ['flip-board', 'peak hour'],
  ['stack-map', 'tools'],
  ['pentagon', 'activity']
])('explains the lock for %s only when data is missing', (id, detail) => {
  expect(lockReason(id, sample)).toBeNull()
  expect(lockReason(id, missing)).toContain(detail)
})

function row(state: State) {
  return renderToStaticMarkup(<Stage state={state} send={() => {}} posterRef={createRef()} />)
}

it.each([
  ['one-last-run', ['Pilot Status', 'Night Radar', 'Terrain Ahead', 'Voice Recorder', 'Token Invaders']],
  ['still-building', ['Facts Label', 'Blueprint', 'Flip Board', 'Stack Map', 'Pentagon']]
] as const)('lists five templates in order for %s', (poster, names) => {
  const html = row({ ...initialState, poster })
  expect([...html.matchAll(/role="radio"[^>]*aria-label="([^"]+)"/g)].map((match) => match[1])).toEqual(names)
  expect(html.match(/aria-checked="true"/g)).toHaveLength(1)
})

it('keeps locked previews and selects the first available template', () => {
  const html = row({ ...initialState, recap: { ...sample, habits: null } })
  expect(html.match(/disabled=""/g)).toHaveLength(4)
  expect(html).toMatch(/aria-checked="true"[^>]*aria-label="Terrain Ahead"/)
  expect(html).toContain('Needs your prompt history')
})
