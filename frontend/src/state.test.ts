import { sample } from '@recap/core/sample'
import { describe, expect, it } from 'vitest'
import { canFinish, hasNumbers, initialState, reduce } from './state.ts'

const mine = { ...sample, sample: false }
const ready = reduce(initialState, { type: 'recap', recap: mine })

describe('state', () => {
  it('never finishes a sample poster or skips ahead of the numbers', () => {
    expect(canFinish(initialState)).toBe(false)
    expect(reduce(initialState, { type: 'finish', to: 'rendering' }).finish).toBe('idle')
    expect(reduce(initialState, { type: 'step', to: 'template' }).step).toBe('poster')
  })

  it('drops a finished poster when a number, template or poster changes', () => {
    const done = reduce(ready, { type: 'finish', to: 'closed' })
    expect(done.finish).toBe('closed')
    expect(reduce(done, { type: 'recap', recap: mine }).finish).toBe('idle')
    expect(reduce(done, { type: 'template', id: 'pilot-status' }).finish).toBe('idle')
    expect(reduce(done, { type: 'poster', to: 'still-building' }).finish).toBe('idle')
  })

  it('refuses to finish a locked template', () => {
    const noHabits = reduce(ready, { type: 'recap', recap: { ...mine, habits: null } })
    expect(canFinish(reduce(noHabits, { type: 'template', id: 'pilot-status' }))).toBe(false)
  })

  it('needs numbers for the poster that is chosen', () => {
    const typed = reduce(ready, { type: 'recap', recap: { ...mine, github: null } })
    expect(hasNumbers(typed)).toBe(true)
    expect(hasNumbers(reduce(typed, { type: 'poster', to: 'still-building' }))).toBe(false)
  })
})
