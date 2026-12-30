export type Env = { GITHUB_TOKEN?: string }

const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export default {
  fetch(request: Request, env: Env): Response {
    const { pathname } = new URL(request.url)
    // Says only whether GitHub lookup is on. The token itself never leaves the Worker.
    if (pathname === '/api/health') return json({ ok: true, github: Boolean(env.GITHUB_TOKEN) })
    return json({ error: 'not_found' }, 404)
  }
}
