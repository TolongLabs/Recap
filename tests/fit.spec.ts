import { expect, type Page } from '@playwright/test'
import { TEMPLATES } from '@recap/core'
import {
  button,
  choice,
  chooseFile,
  command,
  finish,
  heading,
  numbers,
  pick,
  posters,
  type Poster,
  test
} from './fixtures'

const sizes = [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1024, 1366],
  [1280, 600],
  [1440, 900],
  [1920, 1080],
  [2560, 1080]
] as const

test.use({ reducedMotion: 'reduce' })

async function fits(page: Page, action: string) {
  await expect(button(page, action)).toBeInViewport({ ratio: 1 })
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const items = page
    .getByRole('button')
    .or(page.getByRole('radio'))
    .or(page.getByRole('heading'))
    .or(page.getByRole('textbox'))
    .or(page.getByRole('spinbutton'))
    .or(page.getByRole('alert'))
    .or(page.getByRole('paragraph'))
    .or(page.getByRole('listitem'))
    .or(page.getByRole('img'))
  await expect
    .poll(() =>
      items.evaluateAll((elements) => {
        const errors: string[] = []
        const root = document.documentElement
        if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight || scrollX || scrollY)
          errors.push('page scroll')
        // The file input is an invisible layer over its drop zone.
        const seen = elements.filter((el) => !(el instanceof HTMLInputElement && el.type === 'file'))
        const boxes = seen.map((el) => ({
          el,
          rect: el.getBoundingClientRect(),
          name: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 50)
        }))
        for (const [i, { el, rect: r, name }] of boxes.entries()) {
          let top = r.top,
            bottom = r.bottom
          let left = r.left,
            right = r.right
          if (r.width < 1 || r.height < 1) errors.push('empty: ' + name)
          if (!(el instanceof HTMLInputElement) && el.clientWidth && el.scrollWidth > el.clientWidth + 1)
            errors.push('horizontal overflow: ' + name)
          if (
            // A tight line height lets letters pass a heading's box without being cut.
            !/^H\d$/.test(el.tagName) &&
            el.clientHeight &&
            el.scrollHeight > el.clientHeight + 1 &&
            !['auto', 'scroll'].includes(getComputedStyle(el).overflowY)
          )
            errors.push('vertical overflow: ' + name)
          for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
            const style = getComputedStyle(p)
            const bounds = p.getBoundingClientRect()
            // The phone template strip can scroll horizontally within its own bounds.
            if (innerWidth < 640 && ['auto', 'scroll'].includes(style.overflowX)) {
              left = Math.max(left, bounds.left)
              right = Math.min(right, bounds.right)
            } else if (style.overflowX !== 'visible' && (left < bounds.left - 1 || right > bounds.right + 1))
              errors.push('clipped horizontally: ' + name)
            if (innerHeight < 720 && ['auto', 'scroll'].includes(style.overflowY)) {
              top = Math.max(top, bounds.top)
              bottom = Math.min(bottom, bounds.bottom)
            } else if (style.overflowY !== 'visible' && (top < bounds.top - 1 || bottom > bounds.bottom + 1))
              errors.push('clipped vertically: ' + name)
          }
          if (right > left && (left < -1 || right > innerWidth + 1)) errors.push('outside horizontally: ' + name)
          if (bottom > top && (top < -1 || bottom > innerHeight + 1)) errors.push('outside viewport: ' + name)
          // Compare only the visible part of a row in a scrolling panel.
          boxes[i]!.rect = new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top))
          if (bottom <= top || right <= left) continue
          for (const other of boxes.slice(0, i)) {
            if (other.el.contains(el)) continue
            const b = other.rect
            if (
              Math.min(right, b.right) - Math.max(left, b.left) > 1 &&
              Math.min(bottom, b.bottom) - Math.max(top, b.top) > 1
            )
              errors.push(name + ' overlaps ' + other.name)
          }
        }
        return errors
      })
    )
    .toEqual([])
}

async function stage(page: Page, poster: Poster, templateStep = false) {
  const id = poster === 'One Last Run' ? 'one-last-run' : 'still-building'
  const phone = page.viewportSize()!.width < 640
  if (!phone || templateStep) {
    for (const template of TEMPLATES.filter((t) => t.poster === id)) {
      const thumbnail = choice(page, template.name)
      if (phone) await thumbnail.scrollIntoViewIfNeeded()
      await expect(thumbnail).toBeInViewport({ ratio: 1 })
    }
  }
  const preview = page.getByRole('img', {
    name: new RegExp(poster + '|' + (poster === 'One Last Run' ? 'Token Invaders' : 'Facts Label'), 'i')
  })
  await expect
    .poll(() =>
      preview.evaluateAll((images) =>
        images.some((image) => {
          const r = image.getBoundingClientRect()
          return r.width > 60 && r.height > 80 && r.top >= 0 && r.bottom <= innerHeight
        })
      )
    )
    .toBe(true)
}

for (const [width, height] of sizes) {
  for (const long of [false, true]) {
    test('@chromium ' + width + 'x' + height + (long ? ' long content and error' : ' standard'), async ({ page }) => {
      const viewport = { width, height }
      await page.setViewportSize(viewport)
      await page.goto('/#make')
      if (width < 640) {
        await expect(heading(page, 'Still Building')).toBeVisible()
        await fits(page, 'Switch to One Last Run')
        await stage(page, 'Still Building')
        await button(page, 'Switch to One Last Run').click()
        await expect(button(page, 'Copy Link')).toBeVisible()
        await fits(page, 'Type My Numbers')
        await stage(page, 'One Last Run')
        await page.setViewportSize({ width: 1440, height: 900 })
      }
      for (const poster of posters) {
        const data = numbers(long)
        await choice(page, poster).click()
        await command(page).click()
        await stage(page, poster)
        await fits(page, 'Choose File')
        if (long) {
          await chooseFile(page, { ...data, person: { ...data.person, name: data.person.name + 'x' } })
          await expect(page.getByRole('alert')).toContainText(/name/i)
          // The first good file holds both posters' numbers, so only the first round starts empty.
          if (poster === 'One Last Run') await expect(button(page, 'Numbers')).toBeDisabled()
          await fits(page, 'Choose File')
        }
        await chooseFile(page, data)
        await expect(pick(page)).toBeVisible()
        await page.setViewportSize(viewport)
        await stage(page, poster)
        await fits(page, 'Pick a Template')
        await pick(page).click()
        await expect(finish(page)).toBeEnabled()
        if (long && poster === 'One Last Run' && width >= 640) {
          await expect(page.getByText('And 15 more agents')).toBeVisible()
        }
        await stage(page, poster, true)
        if (poster === 'Still Building')
          await expect(page.getByLabel('Name on the Poster')).toHaveValue(data.person.name)
        await fits(page, 'Finish Poster')
        if (poster === 'One Last Run') {
          if (width < 640) await page.setViewportSize({ width: 1440, height: 900 })
          await button(page, 'Poster').click()
        }
      }
    })
  }
}

test('dashboard fit in each browser', async ({ page }) => {
  await page.goto('/#make')
  await expect(heading(page, 'Choose Your Poster')).toBeVisible()
  await fits(page, 'Copy Prompt')
})
