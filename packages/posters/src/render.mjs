// bun run posters [template ...]: draws the sample to packages/posters/dist
import fs from 'node:fs'
import { sample } from '@recap/core/sample'
import { Resvg } from '@resvg/resvg-js'
import { POSTERS } from './index.mjs'
import { loadFonts, loadPlates } from './node.mjs'

const out = new URL('../dist/', import.meta.url)
const wanted = process.argv.slice(2)
loadFonts()
const plates = loadPlates()
fs.mkdirSync(out, { recursive: true })
for (const [id, draw] of Object.entries(POSTERS)) {
  if (wanted.length && !wanted.includes(id)) continue
  const image = new Resvg(draw(sample, plates), { font: { loadSystemFonts: false } }).render()
  fs.writeFileSync(new URL(`${id}.png`, out), image.asPng())
  console.log(`${id} ${image.width}x${image.height}`)
}
