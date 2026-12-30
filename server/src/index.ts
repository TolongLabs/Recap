import { readGithub, validGithubInput } from '@recap/core/github'

export type Env = {
  GITHUB_TOKEN?: string
  GITHUB_LIMIT?: { limit: (options: { key: string }) => Promise<{ success: boolean }> }
}

const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

const down = () => json({ error: 'github_down' }, 503)

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url)
    if (pathname === '/api/health') return json({ ok: true, github: Boolean(env.GITHUB_TOKEN) })
    if (request.method !== 'GET' || !pathname.startsWith('/api/github/')) return json({ error: 'not_found' }, 404)
    const login = pathname.slice('/api/github/'.length)
    const tz = searchParams.get('tz') ?? ''
    if (!validGithubInput(login, tz) || searchParams.getAll('tz').length !== 1) return json({ error: 'bad_login' }, 400)
    const token = env.GITHUB_TOKEN?.trim()
    if (!token || !env.GITHUB_LIMIT) return down()
    try {
      const key = request.headers.get('CF-Connecting-IP') || 'unknown'
      const decision = await env.GITHUB_LIMIT.limit({ key })
      if (!decision.success) return json({ error: 'slow_down' }, 429)
    } catch {
      return down()
    }
    try {
      return json(
        await readGithub({
          login,
          tz,
          year: 2026,
          query: async (document, variables) => {
            const response = await fetch('https://api.github.com/graphql', {
              method: 'POST',
              redirect: 'error',
              headers: { authorization: `Bearer ${token}`, 'user-agent': 'recap', 'content-type': 'application/json' },
              body: JSON.stringify({ query: document, variables })
            })
            if (!response.ok) throw new Error()
            return response.json()
          }
        })
      )
    } catch (error) {
      return error instanceof Error && error.message === 'no_user' ? json({ error: 'no_user' }, 404) : down()
    }
  }
}
