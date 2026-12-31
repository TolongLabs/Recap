import { createHash } from 'node:crypto'
import { POSTERS } from './index.mjs'

/** Changes whenever a sample poster would look different. Fonts must be loaded first. */
export function stamp(sample) {
  const hash = createHash('sha256')
  const plates = { cockpit: '', glass: '', campus: '' }
  for (const [id, draw] of Object.entries(POSTERS)) hash.update(id).update(draw(sample, plates))
  return hash.digest('hex').slice(0, 16)
}
