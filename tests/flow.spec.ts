import { expect, test } from '@playwright/test'
import { button, chooseFile, finish, heading, numbers, openCommand, pick } from './fixtures'

test('Command imports the agent figures and missing months', async ({ page }) => {
  const recap = numbers()
  await openCommand(page)
  for (const step of ['Numbers', 'Template']) await expect(button(page, step)).toBeDisabled()
  await chooseFile(page, recap)
  await expect(heading(page, 'Check Your Numbers')).toBeVisible()
  const agents = recap.agents!
  const habits = recap.habits!
  const hours = Array.from({ length: 24 }, (_, h) => habits.hourByMonth!.reduce((sum, month) => sum + month[h]!, 0))
  const peak = hours.indexOf(Math.max(...hours))
  const fields = [
    [/^Agent Tokens$/i, /^(14(\.0)?B|14,000,000,000|14000000000)$/i],
    [/Est\. API Cost/i, /^\$?6(\.3K|,?300)(\.00)?$/i],
    [/Top Model/i, agents.byModel[0]!.name],
    [/Day Streak/i, String(habits.streakDays)],
    [/All-Nighters/i, String(habits.allNighters)],
    [/Busiest Hour/i, (peak % 12 || 12) + (peak >= 12 ? ' PM' : ' AM')],
    [/Prompts With .?Please/i, String(habits.please)],
    [/Subagents/i, String(agents.subagents)]
  ] as const
  for (const [label, value] of fields) await expect(page.getByLabel(label)).toHaveValue(value)
  await expect(
    page.getByText('No logs found for January and February. If you used agents then, your real total is higher.', {
      exact: true
    })
  ).toBeVisible()
  await pick(page).click()
  await expect(finish(page)).toBeEnabled()
  for (const agent of agents.byAgent) {
    await expect(page.getByText(agent.name, { exact: true })).toBeVisible()
    const compact = agent.tokens >= 1e9 ? agent.tokens / 1e9 + 'B' : agent.tokens / 1e6 + 'M'
    await expect(page.getByText(compact, { exact: true })).toBeVisible()
  }
  await page.goBack()
  await expect(heading(page, 'Check Your Numbers')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Template')).toBeDisabled()
})

test('Command imports GitHub totals and the poster name', async ({ page }) => {
  const recap = numbers()
  await openCommand(page, 'Still Building')
  await chooseFile(page, recap)
  const gh = recap.github!
  for (const [label, value] of Object.entries({
    Contributions: gh.total,
    Commits: gh.commits,
    'Pull Requests': gh.pullRequests,
    Issues: gh.issues,
    'Private Work': gh.private
  })) {
    await expect(page.getByLabel(label, { exact: true })).toHaveValue(
      new RegExp('^' + value.toLocaleString('en-US').replace(',', ',?') + '$')
    )
  }
  await pick(page).click()
  await expect(page.getByLabel('Name on the Poster')).toHaveValue(recap.person.name)
})
