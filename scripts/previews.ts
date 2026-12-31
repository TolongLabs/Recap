// bun run previews: draws the sample posters as the images the site shows before anyone adds numbers.
import fs from 'node:fs'
import { chromium } from '@playwright/test'
import { sample } from '../packages/core/src/sample.ts'
import { POSTERS } from '../packages/posters/src/index.mjs'
import { loadFonts, loadPlates } from '../packages/posters/src/node.mjs'
import { stamp } from '../packages/posters/src/stamp.mjs'

const out = new URL('../frontend/public/previews/', import.meta.url)
loadFonts()
const plates = loadPlates()
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [id, draw] of Object.entries(POSTERS)) {
  const images = await page.evaluate(
    async (svg) => {
      const image = new Image()
      image.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
      await image.decode()
      const tall = image.naturalHeight > image.naturalWidth
      const sizes = tall ? [1080, 1350, 240, 300] : [1600, 900, 320, 180]
      const paint = (source: CanvasImageSource, width: number, height: number) => {
        const canvas = document.createElement('canvas')
        Object.assign(canvas, { width, height })
        const pen = canvas.getContext('2d')!
        pen.imageSmoothingQuality = 'high'
        pen.drawImage(source, 0, 0, width, height)
        return canvas
      }
      const large = paint(image, sizes[0]!, sizes[1]!)
      return [large, paint(large, sizes[2]!, sizes[3]!)].map((c) => c.toDataURL('image/webp', 0.82).split(',')[1]!)
    },
    draw(sample, plates)
  )
  for (const [i, name] of [id, `${id}-small`].entries())
    fs.writeFileSync(new URL(`${name}.webp`, out), Buffer.from(images[i]!, 'base64'))
}
await browser.close()
fs.writeFileSync(new URL('stamp.txt', out), stamp(sample) + '\n')
console.log(fs.readdirSync(out).length, 'files')
