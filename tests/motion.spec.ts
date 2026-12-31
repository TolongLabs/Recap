import { expect, type Page } from '@playwright/test'
import { button, choice, chooseFile, command, finish, heading, numbers, pick, test } from './fixtures'

test.describe('full motion', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('a new template develops out of halftone dots', async ({ page }) => {
    await page.goto('/#make')
    await expect(page.locator('.stage-poster img')).toBeVisible()
    await choice(page, 'Night Radar').click()
    const names = () => page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName))
    await expect.poll(names).toEqual(expect.arrayContaining(['stage-develop', 'stage-break']))
    await expect.poll(names).not.toContain('stage-develop')
    await expect(page.locator('.stage-poster img')).toHaveCount(1)
  })
})

test.use({ reducedMotion: 'reduce' })

async function staysStill(page: Page) {
  await page.mouse.move(10, 10)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const frame = () => page.screenshot({ caret: 'hide' })
  const first = await frame()
  let start = await page.evaluate(() => performance.now())
  for (const [x, y] of [
    [550, 330],
    [880, 540],
    [600, 600]
  ] as const) {
    await page.mouse.move(x, y)
    await page.waitForFunction((t) => performance.now() - t >= 360, start)
    start = await page.evaluate(() => performance.now())
    expect((await frame()).equals(first), 'unexpected movement after pointer input').toBe(true)
  }
}

test('still hero and still finish card remain usable without drift, tilt or confetti', async ({ page }) => {
  await page.goto('/')
  await expect(button(page, 'Make My Poster')).toBeVisible()
  await staysStill(page)
  await button(page, 'Make My Poster').click()
  await expect(heading(page, 'Choose Your Poster')).toBeFocused()
  await command(page).click()
  await chooseFile(page, numbers())
  await pick(page).click()
  await choice(page, 'Night Radar').click()
  await expect(heading(page, 'Night Radar')).toBeVisible()
  await finish(page).click()
  const dialog = page.getByRole('dialog')
  await expect(button(dialog, 'Download PNG')).toBeVisible({ timeout: 15000 })
  await staysStill(page)
  await button(dialog, 'Close').click()
  await expect(button(page, 'Download PNG')).toBeFocused()
  await button(page, 'View Card').click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})
