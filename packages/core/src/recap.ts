import { z } from 'zod'

// recap.json, version 1. Totals, dates and names only: never prompt text, code, paths or keys.
// Objects are strict, so a field that is not listed here is refused instead of carried along.
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const share = z.number().min(0).max(1)
const label = z.string().trim().min(1).max(40)
const isoDay = z.iso.date()
const byDay = z.array(count).min(365).max(366)

export const FAMILIES = ['claude', 'gpt', 'gemini', 'other'] as const
export const STACK_LINES = ['interface', 'quality', 'python', 'platform'] as const

export const agentsSchema = z.strictObject({
  tokens: count,
  costUsd: z.number().nonnegative().nullable(),
  subagents: count.nullable(),
  daily: byDay.nullable(),
  bestDay: z.strictObject({ date: isoDay, tokens: count }).nullable(),
  byAgent: z
    .array(z.strictObject({ name: label, tokens: count }))
    .min(1)
    .max(40),
  byModel: z.array(z.strictObject({ name: label, family: z.enum(FAMILIES), tokens: count })).max(200),
  // Months, 1 to 12, with no local log. The poster says so.
  missingMonths: z.array(z.number().int().min(1).max(12)).max(12)
})

export const habitsSchema = z.strictObject({
  prompts: count.nullable(),
  streakDays: count.max(366).nullable(),
  allNighters: count.max(366).nullable(),
  ultrathink: count.nullable(),
  please: count.nullable(),
  usageChecks: count.nullable(),
  hourByMonth: z.array(z.array(count).length(24)).length(12).nullable(),
  words: z
    .array(z.strictObject({ word: label, total: count, weekly: z.array(count).length(53) }))
    .max(12)
    .nullable()
})

export const githubSchema = z.strictObject({
  total: count,
  commits: count,
  pullRequests: count,
  issues: count,
  private: count,
  daily: byDay,
  publicRepos: count,
  privateRepos: count.nullable(),
  selfMerged: share.nullable(),
  peakHour: z.number().int().min(0).max(23).nullable(),
  medianMergeMinutes: z.number().nonnegative().nullable(),
  shape: z.strictObject({ merged: share, closed: share, active: share, cosigned: share, night: share }).nullable(),
  languages: z.array(z.strictObject({ name: label, share })).max(20),
  tools: z.array(z.strictObject({ name: label, n: count, line: z.enum(STACK_LINES) })).max(40),
  // True when a limit stopped the count early.
  partial: z.boolean()
})

export const recapSchema = z.strictObject({
  version: z.literal(1),
  sample: z.boolean(),
  period: z.strictObject({ from: isoDay, to: isoDay, label, year: z.number().int().min(2020).max(2100) }),
  person: z.strictObject({
    name: label,
    avatar: z
      .string()
      .max(400_000)
      .regex(/^data:image\/(?:png|jpeg|webp);base64,/)
      .nullable()
  }),
  agents: agentsSchema.nullable(),
  habits: habitsSchema.nullable(),
  github: githubSchema.nullable()
})

export type Recap = z.infer<typeof recapSchema>
export type Family = (typeof FAMILIES)[number]
