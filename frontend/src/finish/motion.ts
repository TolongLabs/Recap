// Springs, spin and drag for one card, and paper falling through air. No physics engine.
export const TILT = (14 * Math.PI) / 180
const TURN = Math.PI * 2

export type Spring = { value: number; speed: number }

/** Card spring from docs/DESIGN.md: stiffness 170, damping 18, mass 1. */
export function pull(spring: Spring, target: number, dt: number, stiffness = 170, damping = 18): void {
  spring.speed += ((target - spring.value) * stiffness - spring.speed * damping) * dt
  spring.value += spring.speed * dt
}

/** After a flick the card coasts. Once it is slow, it springs to the nearest view of its front. */
export function coast(spring: Spring, rest: number, dt: number): void {
  if (Math.abs(spring.speed) > 5) {
    spring.speed *= Math.exp(-1.5 * dt)
    spring.value += spring.speed * dt
    return
  }
  pull(spring, Math.round((spring.value - rest) / TURN) * TURN + rest, dt, 60, 11)
}

export type Hold = {
  x: number
  y: number
  dragging: boolean
  spinX: number
  spinY: number
  flicked: boolean
  leaving: boolean
}
type Place = { x: number; y: number; scale: number }

export const newBody = (at: Place) => ({
  x: { value: at.x, speed: 0 },
  y: { value: at.y, speed: 0 },
  scale: { value: at.scale, speed: 0 },
  turnY: { value: -TURN, speed: 0 },
  turnX: { value: 0, speed: 0 },
  landed: false
})

/** Moves the card by one frame. Returns true once, when a closing card is back on the stage. */
export function moveCard(
  card: ReturnType<typeof newBody>,
  held: Hold,
  stage: Place,
  centre: Place,
  delta: number
): boolean {
  const frame = Math.min(delta, 0.05)
  // Small fixed steps keep the springs stable when a frame is late.
  const steps = Math.max(1, Math.ceil(frame * 120))
  const dt = frame / steps
  const goal = held.leaving ? stage : centre
  const [stiff, damp] = held.leaving ? [260, 32] : [90, 15]

  if (held.dragging && !held.leaving) {
    card.turnY.value += held.spinX
    card.turnY.speed = card.turnY.speed * 0.5 + (held.spinX / Math.max(delta, 0.008)) * 0.5
    card.turnX.value = Math.max(-0.9, Math.min(0.9, card.turnX.value + held.spinY))
    card.turnX.speed = 0
    held.flicked = true
  }
  held.spinX = held.spinY = 0

  for (let i = 0; i < steps; i++) {
    pull(card.x, goal.x, dt, stiff, damp)
    pull(card.y, goal.y, dt, stiff, damp)
    pull(card.scale, goal.scale, dt, stiff, damp)
    if (held.leaving) {
      pull(card.turnY, Math.round(card.turnY.value / TURN) * TURN, dt, stiff, damp)
      pull(card.turnX, 0, dt, stiff, damp)
    } else if (!held.dragging) {
      if (held.flicked) coast(card.turnY, held.x * TILT, dt)
      else pull(card.turnY, held.x * TILT, dt, 70, 13)
      pull(card.turnX, -held.y * TILT, dt)
    }
  }
  if (held.flicked && !held.dragging && Math.abs(card.turnY.speed) < 0.4) {
    const turns = Math.round(card.turnY.value / TURN) * TURN
    if (Math.abs(card.turnY.value - turns) < 0.6) {
      card.turnY.value -= turns
      held.flicked = false
    }
  }
  if (!held.leaving || card.landed) return false
  card.landed = Math.abs(card.scale.value - stage.scale) < 0.006 && Math.abs(card.x.value - stage.x) < 2
  return card.landed
}

export type Piece = {
  at: [number, number, number]
  speed: [number, number, number]
  spin: [number, number, number]
  turn: [number, number, number]
  sway: number
  size: number
  color: string
  round: boolean
}

const COLORS = ['#e24b12', '#ff854a', '#d8ffdc', '#c7d9d7', '#f3f3ed', '#ffcc33', '#2b46d8']

export function burst(count: number, height: number, random = Math.random): Piece[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI * (0.08 + random() * 0.84)
    const force = height * (1 + random() * 1.7)
    // One in nine flies past the front of the card.
    const front = i % 9 === 0
    return {
      at: [(random() - 0.5) * height * 0.3, (random() - 0.5) * height * 0.25, front ? 60 : -90 - random() * 160],
      speed: [Math.cos(angle) * force, Math.sin(angle) * force, front ? 190 : (random() - 0.6) * 160],
      spin: [random() * 12 - 6, random() * 12 - 6, random() * 8 - 4],
      turn: [random() * 6, random() * 6, random() * 6],
      sway: random() * 6.28,
      size: height * (0.009 + random() * 0.01),
      color: COLORS[Math.floor(random() * COLORS.length)]!,
      round: i % 2 === 0
    }
  })
}

export function fall(piece: Piece, height: number, time: number, dt: number): void {
  const drag = Math.exp(-1.9 * dt)
  piece.speed[0] = piece.speed[0] * drag + Math.sin(time * 3 + piece.sway) * height * 0.35 * dt
  piece.speed[1] = piece.speed[1] * drag - height * 0.72 * dt
  piece.speed[2] *= drag
  for (const axis of [0, 1, 2] as const) {
    piece.at[axis] += piece.speed[axis] * dt
    piece.turn[axis] += piece.spin[axis] * dt
  }
}
