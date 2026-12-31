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

const heroIsBack = async (page: Page) => {
  await expect(make(page)).toBeInViewport()
  await expect(page.locator('main')).toHaveAttribute('inert')
  await expect(page.getByLabel('Welcome')).not.toHaveAttribute('inert')
}

test('scrolling up from the dashboard brings the hero back, and it opens again', async ({ page }) => {
  await page.goto('/')
  await make(page).click()
  await opened(page)
  const root = page.locator('.drawer-root')
  await page.mouse.move(700, 300)
  await page.mouse.wheel(0, -400)
  await expect(root).toHaveAttribute('data-heading', 'up')
  await heroIsBack(page)
  await page.mouse.wheel(0, page.viewportSize()!.height / 2)
  await expect(root).toHaveAttribute('data-heading', 'down')
  await opened(page)
})

test('a small scroll up lets the dashboard settle back', async ({ page }) => {
  await page.goto('/#make')
  await expect(page.locator('main')).not.toHaveAttribute('inert')
  await page.mouse.move(700, 300)
  await page.mouse.wheel(0, -40)
  const root = page.locator('.drawer-root')
  await expect(root).toHaveAttribute('data-moving')
  await expect(root).not.toHaveAttribute('data-moving')
  await expect(page.locator('main')).not.toHaveAttribute('inert')
})

test('the hero never blinks while it comes back, and no scrollbar shows', async ({ page }) => {
  await page.goto('/')
  await make(page).click()
  await opened(page)
  await page.evaluate(() => {
    const hero = document.querySelector('.drawer-hero')!
    const root = document.querySelector('.drawer-root')!
    const seen: string[] = []
    Object.assign(window, { seen })
    // Runs on every attribute change, so a state that lasts one frame is still caught.
    new MutationObserver(() => {
      const top = hero.getBoundingClientRect().bottom > 1
      if (top) seen.push(getComputedStyle(hero).visibility)
    }).observe(root, { attributes: true, subtree: true })
  })
  await page.mouse.move(700, 300)
  await page.mouse.wheel(0, -400)
  await heroIsBack(page)
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen)
  expect(seen.length).toBeGreaterThan(5)
  expect(seen).not.toContain('hidden')
  expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth)).toBe(0)
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth)).toBe('none')
})

test('Page Up returns to the hero', async ({ page }) => {
  await page.goto('/')
  await make(page).click()
  await opened(page)
  await page.keyboard.press('PageUp')
  await heroIsBack(page)
})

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

    for (const y of [240, 340, 440, 540, 640]) {
      await session.send('Input.dispatchTouchEvent', {
        type: y === 240 ? 'touchStart' : 'touchMove',
        touchPoints: [{ x: 195, y }]
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await heroIsBack(page)
  })
})
