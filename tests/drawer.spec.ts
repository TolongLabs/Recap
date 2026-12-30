import { expect, type Page } from '@playwright/test'
import { button, heading, test } from './fixtures'

const make = (page: Page) => button(page, 'Make My Poster')

async function opened(page: Page) {
  await expect(heading(page, 'Choose Your Poster')).toBeFocused()
  await expect(page.getByLabel('Welcome')).toHaveAttribute('inert')
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
    .toBeLessThanOrEqual(0)
}

test('button opens and the logo closes the drawer', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main')).toHaveAttribute('inert')
  await make(page).click()
  await opened(page)
  await button(page, /Re:26|TolongLabs/i).click()
  await expect(make(page)).toBeInViewport()
  await expect(page.locator('main')).toHaveAttribute('inert')
})

for (const key of ['Enter', 'Space', 'PageDown']) {
  test(key + ' opens from the hero', async ({ page }) => {
    await page.goto('/')
    await expect(make(page)).toBeVisible()
    await page.keyboard.press(key)
    await opened(page)
  })
}

test('a short scroll snaps shut and a half scroll snaps open', async ({ page }) => {
  await page.goto('/')
  await expect(make(page)).toBeVisible()
  const height = page.viewportSize()!.height
  await page.mouse.wheel(0, height * 0.2)
  await page.waitForFunction(() => scrollY > 0)
  await page.waitForFunction(() => scrollY === 0)
  await expect(make(page)).toBeInViewport()
  await page.mouse.wheel(0, height / 2)
  await opened(page)
})

test.describe('touch @chromium', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('a swipe opens the phone dashboard', async ({ page, context }) => {
    await page.goto('/')
    await expect(make(page)).toBeVisible()
    const session = await context.newCDPSession(page)
    for (const y of [740, 640, 540, 440, 340, 240]) {
      await session.send('Input.dispatchTouchEvent', {
        type: y === 740 ? 'touchStart' : 'touchMove',
        touchPoints: [{ x: 195, y }]
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(heading(page, 'Still Building')).toBeFocused()
  })
})
