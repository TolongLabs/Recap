// Invented data for previews, screenshots and tests. Nobody's real numbers.
import type { Recap } from './recap.ts'

const rng = (seed: number) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const scaleTo = (xs: number[], total: number): number[] => {
  const s = xs.reduce((a, b) => a + b, 0)
  const out = xs.map((x) => Math.floor((x * total) / s))
  let left = total - out.reduce((a, b) => a + b, 0)
  const order = xs.map((x, i): [number, number] => [x, i]).sort((a, b) => b[0] - a[0])
  for (let i = 0; left > 0; i = (i + 1) % order.length, left--) {
    const [weight, at] = order[i]!
    if (weight > 0) out[at]!++
  }
  return out
}
const r = rng(26)
const wave = (d: number) => 0.35 + 0.5 * (d / 365) + 0.25 * Math.sin(d / 23) + 0.18 * Math.sin(d / 9 + 2)
const TOKENS = 12_600_000_000
const daily = scaleTo(
  Array.from({ length: 365 }, (_, d) => {
    const wd = (d + 4) % 7
    if (r() < (wd > 4 ? 0.34 : 0.1)) return 0
    return Math.max(0.04, wave(d)) * (0.35 + r() * 1.1) * (r() > 0.94 ? 2.1 : 1)
  }).map((v) => Math.round(v * 1e6)),
  TOKENS / 1000
).map((v) => v * 1000)
const hourShape = [58, 41, 24, 12, 6, 4, 3, 6, 14, 38, 66, 74, 40, 52, 78, 84, 80, 62, 44, 50, 71, 92, 104, 86]
const hourByMonth = Array.from({ length: 12 }, (_, m) =>
  hourShape.map((v) => Math.round((v * (0.18 + m * 0.055) * (0.55 + r() * 0.9)) / 2.05))
)
const prompts = hourByMonth.flat().reduce((a, b) => a + b, 0)
const word = (w: string, total: number, start = 0, end = 52) => ({
  word: w,
  total,
  weekly: scaleTo(
    Array.from({ length: 53 }, (_, i) =>
      i < start || i > end ? 0 : r() < 0.12 ? 0 : 0.35 + r() + 0.5 * Math.sin(i / 4 + w.length)
    ).map((v) => Math.max(0, Math.round(v * 1e4))),
    total
  )
})
const gh = scaleTo(
  Array.from({ length: 365 }, (_, d) => {
    const wd = (d + 4) % 7
    if (r() < (wd > 4 ? 0.46 : 0.15)) return 0
    return Math.round((0.25 + 0.9 * wave(d)) * (0.2 + r() * 1.6) * 1e4)
  }),
  2847
)
export const sample: Recap = {
  version: 1,
  sample: true,
  period: { from: '2026-01-01', to: '2026-12-31', label: '1 Jan – 31 Dec 2026', year: 2026 },
  person: { name: 'Yourname', avatar: null },
  agents: {
    tokens: TOKENS,
    costUsd: 5240,
    subagents: 512,
    daily,
    bestDay: null,
    missingMonths: [1, 2],
    byAgent: [
      { name: 'Claude Code', tokens: 7_200_000_000 },
      { name: 'Codex', tokens: 3_100_000_000 },
      { name: 'Antigravity', tokens: 1_300_000_000 },
      { name: 'Grok Build', tokens: 640_000_000 },
      { name: 'OpenCode', tokens: 360_000_000 }
    ],
    byModel: [
      { name: 'Opus 5.5', family: 'claude', tokens: 4_100_000_000 },
      { name: 'GPT-6.2 Sol', family: 'gpt', tokens: 2_600_000_000 },
      { name: 'Gemini 4', family: 'gemini', tokens: 1_300_000_000 }
    ]
  },
  habits: {
    prompts,
    streakDays: 42,
    allNighters: 7,
    ultrathink: 28,
    please: 318,
    usageChecks: 164,
    hourByMonth,
    words: [
      word('fix', 904),
      word('why', 512),
      word('again', 377),
      word('please', 318),
      word('/usage', 164, 8),
      word('ultrathink', 28, 34),
      word('thank you', 21),
      word('sorry', 4)
    ]
  },
  github: {
    partial: false,
    total: 2847,
    commits: 1623,
    pullRequests: 398,
    issues: 256,
    private: 570,
    daily: gh,
    publicRepos: 15,
    privateRepos: 8,
    selfMerged: 0.96,
    peakHour: 2,
    medianMergeMinutes: 18,
    shape: { merged: 0.94, closed: 0.81, active: gh.filter(Boolean).length / 365, cosigned: 0.48, night: 0.28 },
    languages: [
      { name: 'TypeScript', share: 0.54 },
      { name: 'Python', share: 0.27 },
      { name: 'Go', share: 0.12 }
    ],
    tools: [
      { name: 'React', n: 14, line: 'interface' },
      { name: 'Tailwind', n: 11, line: 'interface' },
      { name: 'Docker', n: 9, line: 'platform' },
      { name: 'Vite', n: 8, line: 'interface' },
      { name: 'Playwright', n: 8, line: 'quality' },
      { name: 'Vitest', n: 7, line: 'quality' },
      { name: 'Zod', n: 6, line: 'quality' },
      { name: 'FastAPI', n: 5, line: 'python' },
      { name: 'Pytest', n: 5, line: 'python' },
      { name: 'Postgres', n: 5, line: 'platform' },
      { name: 'Next.js', n: 4, line: 'interface' },
      { name: 'Pydantic', n: 4, line: 'python' },
      { name: 'Biome', n: 3, line: 'quality' },
      { name: 'SQLite', n: 3, line: 'platform' },
      { name: 'Cloudflare', n: 3, line: 'platform' }
    ]
  }
}
