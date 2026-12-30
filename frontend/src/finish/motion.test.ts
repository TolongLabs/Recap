import { describe, expect, it } from 'vitest'
import { burst, coast, fall, moveCard, newBody, pull } from './motion.ts'

const run = (seconds: number, step: (dt: number) => void) => {
  for (let i = 0; i < seconds * 60; i++) step(1 / 60)
}

describe('card motion', () => {
  it('settles on its target within a second and a half', () => {
    const spring = { value: 0, speed: 0 }
    run(1.5, (dt) => pull(spring, 1, dt))
    expect(spring.value).toBeCloseTo(1, 2)
  })

  it('keeps spinning after a flick, then shows its front', () => {
    const spring = { value: 0, speed: 24 }
    run(0.5, (dt) => coast(spring, 0, dt))
    expect(spring.value).toBeGreaterThan(Math.PI * 2)
    run(6, (dt) => coast(spring, 0, dt))
    const turns = spring.value / (Math.PI * 2)
    expect(turns).toBeCloseTo(Math.round(turns), 2)
  })

  it('throws confetti up, then lets all of it sink', () => {
    const pieces = burst(200, 900, () => 0.5)
    const start = pieces[1]!.at[1]
    run(0.2, (dt) => pieces.forEach((piece) => fall(piece, 900, 0, dt)))
    expect(pieces[1]!.at[1]).toBeGreaterThan(start)
    run(4, (dt) => pieces.forEach((piece) => fall(piece, 900, 0, dt)))
    expect(Math.max(...pieces.map((piece) => piece.at[1]))).toBeLessThan(0)
  })

  it('flies back to the stage and says so once', () => {
    const stage = { x: 300, y: 40, scale: 0.8 }
    const card = newBody(stage)
    const held = { x: 0, y: 0, dragging: false, spinX: 0, spinY: 0, flicked: false, leaving: false }
    run(2, (dt) => moveCard(card, held, stage, { x: 0, y: 0, scale: 1 }, dt))
    expect(card.scale.value).toBeCloseTo(1, 2)
    held.leaving = true
    let landings = 0
    run(1.5, (dt) => (landings += Number(moveCard(card, held, stage, { x: 0, y: 0, scale: 1 }, dt))))
    expect(landings).toBe(1)
  })
})
