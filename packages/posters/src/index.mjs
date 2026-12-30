import { blueprint, facts, flip, pentagon, stack } from './campus.mjs'
import { invaders, pilot, radar, terrain, voice } from './cockpit.mjs'

export { FONT_FILES, setFont } from './draw.mjs'

// Template id to (recap, plates) => SVG string.
export const POSTERS = {
  'pilot-status': pilot,
  'night-radar': radar,
  'terrain-ahead': terrain,
  'voice-recorder': voice,
  'token-invaders': invaders,
  'facts-label': facts,
  blueprint,
  'flip-board': flip,
  'stack-map': stack,
  pentagon
}
