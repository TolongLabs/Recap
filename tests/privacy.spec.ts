import { expect, test } from '@playwright/test'
import { button, chooseFile, finish, numbers, openCommand, pick } from './fixtures'

test.use({ serviceWorkers: 'block' })

test('rejected content never leaves the page, including during export and unload', async ({
  page,
  context,
  baseURL
}) => {
  const origin = new URL(baseURL!).origin
  const marker = 'invented violet lighthouse 731'
  const violations: string[] = []
  function inspect(raw: string, ...parts: string[]) {
    const url = new URL(raw)
    const address = url.origin.replace(/^ws/, 'http')
    if (address !== origin) violations.push('Foreign origin ' + address)
    for (const part of [raw, ...parts]) {
      const decoded = part
        .replace(/\+/g, ' ')
        .replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      if (decoded.includes(marker) || part.includes(Buffer.from(marker).toString('base64'))) {
        violations.push('Marker in request to ' + address)
      }
    }
  }

  await context.route('**/*', async (route) => {
    const req = route.request()
    inspect(req.url(), JSON.stringify(await req.allHeaders()), req.postDataBuffer()?.toString() ?? '')
    if (violations.length) await route.abort()
    else await route.continue()
  })
  // The request event includes redirect hops that Playwright does not route again.
  context.on('request', (req) =>
    inspect(req.url(), JSON.stringify(req.headers()), req.postDataBuffer()?.toString() ?? '')
  )
  await context.routeWebSocket('**/*', (socket) => {
    inspect(socket.url())
    if (violations.length) return socket.close()
    const server = socket.connectToServer()
    socket.onMessage((message) => {
      inspect(socket.url(), message.toString())
      if (!violations.length) server.send(message)
    })
  })
  try {
    await openCommand(page)
    await chooseFile(page, { ...numbers(), prompts: [marker] })
    await expect(page.getByRole('alert')).toContainText(/prompts/i)
    await expect(page.getByText(marker, { exact: false })).toHaveCount(0)
    const valid = numbers()
    await chooseFile(page, valid)
    await pick(page).click()
    await finish(page).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible({ timeout: 15000 })
    const pending = page.waitForEvent('download')
    await button(dialog, 'Download PNG').click()
    const stream = await (await pending).createReadStream()
    const chunks: Buffer[] = []
    for await (const chunk of stream) chunks.push(chunk)
    expect(Buffer.concat(chunks).includes(marker)).toBe(false)
    await page.goto('about:blank')
  } finally {
    expect(violations).toEqual([])
  }
})
