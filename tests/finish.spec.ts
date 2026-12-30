import { expect, type Locator, type Page } from '@playwright/test'
import { button, finish, openCard, test } from './fixtures'

async function checkPNG(page: Page, action: Locator, name: string, width: number, height: number) {
  const pending = page.waitForEvent('download')
  await action.click()
  const download = await pending
  expect(download.suggestedFilename()).toBe(name)
  const stream = await download.createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(chunk)
  expect(await download.failure()).toBeNull()
  const header = Buffer.concat(chunks)
  expect(header.subarray(0, 16).toString('hex')).toBe('89504e470d0a1a0a0000000d49484452')
  expect([header.readUInt32BE(16), header.readUInt32BE(20)]).toEqual([width, height])
}

for (const [poster, name, width, height] of [
  ['One Last Run', 'recap-one-last-run.png', 1080, 1350],
  ['Still Building', 'recap-still-building.png', 1920, 1080]
] as const) {
  test(poster + ' downloads from the card and dashboard', async ({ page }) => {
    const dialog = await openCard(page, poster)
    await checkPNG(page, button(dialog, 'Download PNG'), name, width, height)
    await button(dialog, 'Close').click()
    await expect(dialog).toBeHidden()
    const download = button(page, 'Download PNG')
    await expect(download).toBeFocused()
    await checkPNG(page, download, name, width, height)
    await button(page, 'View Card').click()
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    if (poster === 'Still Building') {
      await page.getByLabel('Name on the Poster').fill('Yourname Three')
      await expect(download).toHaveCount(0)
      await expect(finish(page)).toBeEnabled()
    }
  })
}
