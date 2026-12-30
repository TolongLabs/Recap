import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { button, chooseFile, command, finish, heading, numbers, pick, test } from './fixtures'

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let i = 0; i < 40; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
}

/** Text that is still fading in has no fair contrast to measure. */
async function settled(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity)
  )
}

/**
 * Firefox can crash when a scan reads ARIA element references such as `ariaLabelledByElements`.
 * The site only sets the plain `aria-*` attributes, which axe reads when these are missing.
 */
function hideElementReferences() {
  for (const name of Object.getOwnPropertyNames(Element.prototype)) {
    if (/^aria\w+Elements?$/.test(name)) Reflect.deleteProperty(Element.prototype, name)
  }
}

async function audit(page: Page) {
  await settled(page)
  const { violations } = await new AxeBuilder({ page }).analyze()
  // Axe finishes in a tab of its own, which can take the keyboard with it.
  await page.bringToFront()
  expect
    .soft(
      violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => ({ rule: v.id, targets: v.nodes.map((n) => n.target) }))
    )
    .toEqual([])
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.slow()
    test.use({ colorScheme, reducedMotion: 'reduce' })
    test('keyboard flow and axe on every step', async ({ page, browserName }) => {
      if (browserName === 'firefox') await page.addInitScript(hideElementReferences)
      await page.goto('/')
      const enter = () => page.keyboard.press('Enter')
      await tabTo(page, button(page, 'Make My Poster'))
      await audit(page)
      await enter()
      await expect(heading(page, 'Choose Your Poster')).toBeFocused()
      await tabTo(page, page.getByRole('radio', { name: 'Ask Agent' }))
      await page.keyboard.press('ArrowRight')
      await expect(command(page)).toBeFocused()
      await enter()
      await tabTo(page, button(page, 'Choose File'))
      await audit(page)
      await chooseFile(page, numbers(), true)
      await tabTo(page, pick(page))
      await audit(page)
      await enter()
      await tabTo(page, finish(page))
      await audit(page)
      await enter()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible({ timeout: 15000 })
      await audit(page)
      for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
        await page.keyboard.press(key)
        expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
      }
      await tabTo(page, button(dialog, 'Download PNG'))
      const pending = page.waitForEvent('download')
      await enter()
      expect(await (await pending).failure()).toBeNull()
      await page.keyboard.press('Escape')
      await expect(button(page, 'Download PNG')).toBeFocused()
      await audit(page)
    })
  })
}
