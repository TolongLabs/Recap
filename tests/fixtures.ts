import { test as base, type Locator, type Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { recapSchema, type Recap } from '@recap/core'
import { sample } from '@recap/core/sample'

export const posters = ['One Last Run', 'Still Building'] as const
export type Poster = (typeof posters)[number]

export function numbers(long = false): Recap {
  const recap = recapSchema.parse({ ...sample, sample: false })
  // Distinguish imported values from a dashboard still showing its preview.
  recap.person.name = long ? 'Yourname'.repeat(5) : 'Yourname Two'
  const agents = recap.agents!
  agents.tokens = 14_000_000_000
  agents.byAgent[0]!.tokens += 1_400_000_000
  agents.daily![345]! += 1_400_000_000
  agents.costUsd = 6300
  agents.subagents = 419
  agents.byModel[0]!.name = 'Sample Model'
  const habits = recap.habits!
  habits.streakDays = 53
  habits.allNighters = 9
  habits.please = 321
  const please = habits.words!.find((entry) => entry.word === 'please')!
  please.total = habits.please
  please.weekly[10]! += 3
  habits.hourByMonth![11]![21]! += 1000
  habits.prompts! += 1000
  const github = recap.github!
  github.commits += 100
  github.pullRequests += 10
  github.issues += 20
  github.private += 30
  github.total += 160
  github.daily[345]! += 160
  if (long) {
    agents.byAgent = Array.from({ length: 20 }, (_, i) => ({
      name: 'Sample Agent ' + (i + 1),
      tokens: agents.tokens / 20
    }))
  }
  return recapSchema.parse(recap)
}

export function file(data: unknown) {
  return { name: 'recap.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) }
}

export const button = (scope: Page | Locator, name: string | RegExp) => scope.getByRole('button', { name, exact: true })
export const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })
export const source = (page: Page, name: string) => page.getByRole('radio', { name, exact: true })
export const command = (page: Page) => source(page, 'Command')

/** The site with GitHub lookup switched on, as it is once the owner has added the token. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/api/health', (route) => route.fulfill({ json: { ok: true, github: true } }))
    // Listening early makes the browser hand over file pickers before the first key press.
    page.on('filechooser', () => undefined)
    await use(page)
  }
})
export const pick = (page: Page) => button(page, 'Pick a Template')
export const finish = (page: Page) => button(page, 'Finish Poster')

export function choice(page: Page, name: string) {
  const pattern = new RegExp('^' + name + '\\b', 'i')
  return button(page, pattern).or(page.getByRole('radio', { name: pattern }))
}

export async function openCommand(page: Page, poster: Poster = 'One Last Run') {
  await page.goto('/#make')
  await choice(page, poster).click()
  await command(page).click()
}

export async function chooseFile(page: Page, data: unknown, keyboard = false) {
  const chooser = page.waitForEvent('filechooser')
  if (keyboard) await page.keyboard.press('Enter')
  else await button(page, 'Choose File').click()
  await (await chooser).setFiles(file(data))
}

export async function toTemplate(page: Page, poster: Poster = 'One Last Run') {
  await openCommand(page, poster)
  await chooseFile(page, numbers())
  await pick(page).click()
  await expect(finish(page)).toBeEnabled()
}

export async function openCard(page: Page, poster: Poster = 'One Last Run') {
  await toTemplate(page, poster)
  await finish(page).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 15000 })
  return dialog
}
