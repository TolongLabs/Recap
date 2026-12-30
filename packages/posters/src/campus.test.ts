import { createHash } from 'node:crypto'
import type { Recap } from '@recap/core'
import { sample } from '@recap/core/sample'
import { beforeAll, expect, it, vi } from 'vitest'
import { blueprint, facts, flip, pentagon, stack } from './campus.ts'
import { Board } from './draw.mjs'
import { loadFonts } from './node.mjs'

const plates = { cockpit: 'plate', glass: 'plate', campus: 'plate' }
const drawings = { blueprint, facts, flip, pentagon, stack }
const recap = (changes: Partial<NonNullable<Recap['github']>>): Recap => {
  if (!sample.github) throw new Error('Expected sample GitHub data')
  return { ...sample, github: { ...sample.github, ...changes } }
}

// Text becomes paths. Observe the strings while still drawing each path.
function labels(draw: typeof facts, data: Recap) {
  const text = vi.spyOn(Board.prototype, 'text')
  try {
    draw(data, plates)
    return text.mock.calls.map(([value]) => String(value))
  } finally {
    text.mockRestore()
  }
}

beforeAll(() => loadFonts())

// Taken from the original campus.mjs with the placeholder plate above.
const original: Record<string, string> = {
  blueprint: '4d91f9442eaf96e184f5e2281a5e8a70272d06ca7d04d3dd7606d39f79689e73',
  facts: '7b5a80af4a35f89240d39f2f23e504098eca9b26240397f1220c891872316a20',
  flip: '9d2b18bff85d9235d781875932029a1685f9c0ead8b2d8a73f0c5e91c87db6ba',
  pentagon: 'ed192a270803c423f2075d11b63827c3abece6a2bbddd8e410bbaf828c3104aa',
  stack: '8712052365b5b50f63f6a47dab881e7296869dc3e7398c9e11a1f311b4649869'
}
for (const [name, draw] of Object.entries(drawings)) {
  it(`${name} preserves the sample SVG`, () => {
    const svg = draw(sample, plates)
    expect(createHash('sha256').update(svg).digest('hex')).toBe(original[name])
  })
}

it('aligns windows to Monday including leap day and the last day of 2024', () => {
  const daily = Array<number>(366).fill(0)
  daily[0] = 1
  daily[59] = 3
  daily[365] = 9
  const period = { year: 2024, from: '2024-01-01', to: '2024-12-31', label: '1 Jan – 31 Dec 2024' }
  const svg = facts({ ...recap({ daily }), period }, plates)
  expect(svg).toContain('x="17" y="511" width="17" height="17" fill="url(#w1)"')
  expect(svg).toContain('x="169" y="568" width="17" height="17" fill="url(#w2)"')
  expect(svg).toContain('x="1005" y="530" width="17" height="17" fill="url(#w4)"')
  expect(facts(recap({ daily: daily.slice(0, 365) }), plates)).toContain('x="17" y="568" width="17"')
})

it('uses the reported date range and drops an unknown private count', () => {
  const data = recap({ privateRepos: null })
  data.period = { ...sample.period, to: '2026-06-15', label: '1 Jan – 15 Jun 2026' }
  expect(labels(blueprint, data)).toContain('1 Jan – 15 Jun')
  expect(labels(facts, data)).toContain('15 public repos')
  for (const draw of Object.values(drawings)) {
    expect(labels(draw, recap({ partial: true }))).toContain('From available logs')
  }
})

it('handles zero activity, projects and tool counts with one language', () => {
  const data = recap({
    total: 0,
    commits: 0,
    pullRequests: 0,
    issues: 0,
    private: 0,
    publicRepos: 0,
    privateRepos: null,
    daily: Array<number>(365).fill(0),
    languages: [{ name: 'X', share: 0 }],
    tools: [{ name: 'Y', line: 'interface', n: 0 }]
  })
  data.person = { name: 'A', avatar: null }
  for (const draw of Object.values(drawings)) {
    const svg = draw(data, plates)
    expect(svg).not.toMatch(/NaN|Infinity|undefined|null|url\(#w\d\)/)
    expect(labels(draw, data).join(' ')).not.toMatch(/NaN|Infinity|undefined|null|\/0/)
  }
})

it('fits long labels and retains full Flip Board values with 20 languages', () => {
  const name = 'W'.repeat(40)
  const total = 999_000_000_000
  const data = recap({
    total,
    commits: 998_999_999_997,
    pullRequests: 1,
    issues: 1,
    private: 1,
    publicRepos: total,
    privateRepos: null,
    languages: Array.from({ length: 20 }, () => ({ name, share: 0.05 })),
    tools: [{ name, n: total, line: 'platform' }]
  })
  data.person = { name, avatar: null }
  for (const draw of Object.values(drawings)) expect(draw(data, plates)).not.toMatch(/NaN|Infinity|undefined|null/)
  const rows = labels(flip, data)
  expect(rows).toContain('999,000,000,000')
  expect(rows).toContain('998,999,999,997')
  expect(rows).toContain('999000000000/999000000000')
  expect(rows).toContain(name)
  expect(rows.join('')).toContain('DELAYED')
})

it('rejects injected avatar attributes and keeps a raster data URI', () => {
  const avatar = 'data:image/png;base64,AAAA'
  const render = (src: string) => facts({ ...sample, person: { name: '<script/>', avatar: src } }, plates)
  expect(render(avatar)).toContain(`href="${avatar}"`)
  expect(render(avatar + '" onload="alert(1)')).not.toMatch(/onload|<script|data:image/)
})
