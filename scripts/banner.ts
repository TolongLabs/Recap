// bun run banner: draws the image that link previews show.
import fs from 'node:fs'
import { chromium } from '@playwright/test'

const file = (path: string) => fs.readFileSync(new URL(path, import.meta.url))
const data = (path: string, type: string) => `data:${type};base64,${file(path).toString('base64')}`
const files = '../frontend/node_modules/@fontsource-variable/public-sans/files/'
const html = file('banner/banner.html')
  .toString()
  .replace('SKY', data('banner/sky.jpg', 'image/jpeg'))
  .replace('FONT', data(`${files}public-sans-latin-wght-normal.woff2`, 'font/woff2'))
  .replace('MARK', data('../frontend/public/mark.svg', 'image/svg+xml'))
  .replace('LABS', data('../frontend/public/tolonglabs.webp', 'image/webp'))

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
await page.setContent(html)
await page.evaluate(() => Promise.all([(window as unknown as { done: Promise<void> }).done, document.fonts.ready]))
const jpeg = await page.screenshot({ type: 'jpeg', quality: 80 })
await browser.close()
fs.writeFileSync(new URL('../frontend/public/banner.jpg', import.meta.url), jpeg)
console.log(`banner.jpg ${Math.round(jpeg.length / 1024)} KB`)
