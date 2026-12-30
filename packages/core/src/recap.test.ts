import { describe, expect, it } from 'vitest'
import { openTemplates, recapSchema, TEMPLATES } from './index.ts'
import { sample } from './sample.ts'

describe('recap.json', () => {
  it('accepts the sample, and its parts add up', () => {
    expect(recapSchema.safeParse(sample).error).toBeUndefined()
    const { agents, github } = sample
    expect(agents!.daily!.reduce((a, b) => a + b, 0)).toBe(agents!.tokens)
    expect(agents!.byAgent.reduce((a, b) => a + b.tokens, 0)).toBe(agents!.tokens)
    expect(github!.daily.reduce((a, b) => a + b, 0)).toBe(github!.total)
    expect(github!.commits + github!.pullRequests + github!.issues + github!.private).toBe(github!.total)
  })

  it('refuses a field it does not know, so prompt text cannot ride along', () => {
    expect(recapSchema.safeParse({ ...sample, prompts: ['secret'] }).success).toBe(false)
    expect(recapSchema.safeParse({ ...sample, habits: { ...sample.habits, lastPrompt: 'secret' } }).success).toBe(false)
  })

  it('refuses a remote avatar, so opening a file never calls another site', () => {
    const person = { name: 'Yourname', avatar: 'https://example.com/a.png' }
    expect(recapSchema.safeParse({ ...sample, person }).success).toBe(false)
  })
})

describe('templates', () => {
  it('opens all ten for the full sample', () => {
    expect(openTemplates(sample)).toEqual(TEMPLATES.map((template) => template.id))
  })

  it('opens only Token Invaders for typed numbers', () => {
    const typed = {
      ...sample,
      github: null,
      agents: {
        ...sample.agents!,
        daily: null,
        byModel: [],
        costUsd: null,
        subagents: null,
        bestDay: { date: '2026-12-12', tokens: 210_000_000 }
      },
      habits: {
        prompts: null,
        streakDays: 42,
        allNighters: null,
        ultrathink: null,
        please: null,
        usageChecks: null,
        hourByMonth: null,
        words: null
      }
    }
    expect(recapSchema.safeParse(typed).error).toBeUndefined()
    expect(openTemplates(typed)).toEqual(['token-invaders'])
  })
})
