import type { Recap } from '@recap/core'
import { sample } from '@recap/core/sample'
import { beforeAll, expect, it, vi } from 'vitest'
import { CREW, invaders, pilot, radar, terrain, voice } from './cockpit.ts'
import { Board } from './draw.mjs'
import { loadFonts } from './node.mjs'

const plates = { cockpit: 'plate', glass: 'glass', campus: 'campus' }
const drawings = { pilot, radar, terrain, voice, invaders }

beforeAll(() => loadFonts())

function fixture() {
  const { agents, habits, ...rest } = structuredClone(sample)
  if (!agents || !habits) throw new Error('Incomplete sample')
  return { ...rest, sample: false, agents, habits }
}

function labels(draw: typeof pilot, r: Recap) {
  const text = vi.spyOn(Board.prototype, 'text')
  try {
    expect(draw(r, plates)).not.toMatch(/NaN|Infinity|undefined|\[object/)
    return text.mock.calls.map(([value]) => String(value))
  } finally {
    text.mockRestore()
  }
}

it.each(Object.entries(drawings))('%s marks only real posters with missing months', (_, draw) => {
  const note = 'From available logs'
  const r = fixture()
  expect(labels(draw, sample)).not.toContain(note)
  expect(labels(draw, r)).toContain(note)
  r.agents.missingMonths = []
  expect(labels(draw, r)).not.toContain(note)
})

it('uses the supplied best day and omits an unknown all-nighter count', () => {
  const r = fixture()
  r.agents.daily = null
  r.agents.bestDay = { date: '2026-03-09', tokens: 12500 }
  r.habits.allNighters = null
  const text = labels(invaders, r)
  expect(text).toContain('12.5K ON 9 MAR')
  expect(text.join(' ')).not.toMatch(/ALL-NIGHTERS|null/)
  r.agents.bestDay = null
  expect(() => invaders(r, plates)).toThrow('Missing cockpit data')
  expect(() => terrain(r, plates)).toThrow('Missing cockpit data')
})

it('uses UTC leap days, excludes future peaks and draws the last day of a leap year', () => {
  const r = fixture()
  r.period = { year: 2024, from: '2024-01-01', to: '2024-02-29', label: 'Through February' }
  const daily = Array.from({ length: 366 }, () => 0)
  daily[59] = 5000
  daily[365] = 9000
  r.agents.daily = daily
  expect(labels(invaders, r)).toEqual(expect.arrayContaining(['5K ON 29 FEB', '1 JAN - 29 FEB']))
  expect(labels(terrain, r)).toEqual(expect.arrayContaining(['29 Feb', 'Feb', '29']))
  expect(terrain(r, plates)).toContain('M1442 500V350')
  r.period.to = '2024-12-31'
  expect(labels(invaders, r)).toContain('9K ON 31 DEC')
  expect(labels(terrain, r)).toContain('31 Dec')
  expect(terrain(r, plates)).toContain('M1260 800V530')
})

it('handles one agent and model with no activity without inventing peaks', () => {
  const r = fixture()
  r.agents.tokens = 0
  r.agents.byAgent = [{ name: 'A', tokens: 0 }]
  r.agents.byModel = [{ name: 'B', family: 'other', tokens: 0 }]
  r.agents.daily = Array.from({ length: 365 }, () => 0)
  r.habits.hourByMonth = Array.from({ length: 12 }, () => Array.from({ length: 24 }, () => 0))
  r.habits.words = [{ word: 'thank you', total: 0, weekly: Array.from({ length: 53 }, () => 0) }]
  r.habits.prompts = 0
  expect(labels(pilot, r).join(' ')).not.toMatch(/Peak|SIDE|PACK/)
  expect(labels(radar, r)).not.toContain('Busiest')
  expect(labels(terrain, r)).not.toContain('Highest Peak')
  expect(labels(invaders, r)).not.toContain('HI-SCORE')
  r.habits.please = null
  expect(labels(voice, r)).toContain('0 prompts sent')
})

it('fits large counts, long names and grouped agents with the original other sprite', () => {
  const r = fixture()
  const name = 'W'.repeat(40),
    total = 999_000_000_000
  r.period.label = name
  r.agents.tokens = total
  r.agents.byAgent = Array.from({ length: 20 }, () => ({ name, tokens: total / 20 }))
  r.agents.byModel = Array.from({ length: 30 }, () => ({ name, tokens: total / 30, family: 'other' }))
  r.habits.usageChecks = total
  r.habits.words = [{ word: name, total, weekly: [total, ...Array.from({ length: 52 }, () => 0)] }]
  const sprite = vi.spyOn(Board.prototype, 'sprite')
  try {
    const text = labels(pilot, r)
    expect(sprite.mock.calls.map(([rows]) => rows)).toEqual([CREW.other, CREW.other, CREW.other])
    expect(text).toContain('18 Others')
    expect(text).toContain('999,000,000,000')
  } finally {
    sprite.mockRestore()
  }
  expect(labels(invaders, r)).toContain('OTHERS 899B')
  expect(labels(voice, r)).toContain('999,000,000,000')
})
