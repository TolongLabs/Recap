import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { type Env } from './index.ts'

const get = (path: string, env: Env = {}) =>
  worker.fetch(new Request(`https://recap.test${path}`, { headers: { 'CF-Connecting-IP': '192.0.2.1' } }), env)
const path = '/api/github/Yourname?tz=UTC'
const limit = vi.fn(async () => ({ success: true }))
const env = { GITHUB_TOKEN: 'not-a-real-token', GITHUB_LIMIT: { limit } }
const upstream = vi.fn<typeof fetch>()
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('fetch', upstream)
})
afterEach(() => vi.unstubAllGlobals())

describe('worker', () => {
  it('reports health without showing the token', async () => {
    const text = await (await get('/api/health', env)).text()
    expect(JSON.parse(text)).toEqual({ ok: true, github: true })
    expect(text).not.toContain('not-a-real-token')
  })

  it('answers an unknown route with 404', async () => {
    expect((await get('/api/nope')).status).toBe(404)
  })

  it.each(['-name', 'name-', 'a--b', 'a_b', 'a'.repeat(40), 'a%2Fb', ''])(
    'rejects invalid login %s before calls',
    async (login) => {
      const response = await get('/api/github/' + login + '?tz=UTC', env)
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ error: 'bad_login' })
      expect(limit).not.toHaveBeenCalled()
      expect(upstream).not.toHaveBeenCalled()
    }
  )

  it('rejects invalid zones before calls', async () => {
    expect((await get('/api/github/Yourname?tz=Moon/Sea', env)).status).toBe(400)
    expect(limit).not.toHaveBeenCalled()
    expect(upstream).not.toHaveBeenCalled()
  })

  it('fails closed without credentials or a working binding', async () => {
    limit.mockRejectedValueOnce(new Error(env.GITHUB_TOKEN))
    for (const settings of [{ GITHUB_TOKEN: env.GITHUB_TOKEN }, { GITHUB_LIMIT: env.GITHUB_LIMIT }, env]) {
      const response = await get(path, settings)
      expect(response.status).toBe(503)
      expect(await response.json()).toEqual({ error: 'github_down' })
    }
    expect(upstream).not.toHaveBeenCalled()
  })

  it('limits by address before calling GitHub', async () => {
    limit.mockResolvedValueOnce({ success: false })
    const response = await get(path, env)
    expect(limit).toHaveBeenCalledWith({ key: '192.0.2.1' })
    expect(response.status).toBe(429)
    expect(await response.json()).toEqual({ error: 'slow_down' })
    expect(upstream).not.toHaveBeenCalled()
  })

  it('distinguishes a missing user from an outage and strips errors', async () => {
    upstream
      .mockResolvedValueOnce(Response.json({ data: { user: null } }))
      .mockResolvedValueOnce(Response.json({ data: { user: null }, errors: [{ type: 'NOT_FOUND', path: ['user'] }] }))
      .mockResolvedValueOnce(Response.json({ data: { user: null }, errors: [{ message: env.GITHUB_TOKEN }] }))
      .mockResolvedValueOnce(new Response(env.GITHUB_TOKEN, { status: 401 }))
      .mockRejectedValueOnce(new Error(env.GITHUB_TOKEN))
    for (const status of [404, 404, 503, 503, 503]) {
      const response = await get(path, env)
      expect(response.status).toBe(status)
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(await response.json()).toEqual({ error: status === 404 ? 'no_user' : 'github_down' })
    }
  })

  it('returns only the public 2026 recap', async () => {
    upstream.mockResolvedValueOnce(
      Response.json({
        data: {
          user: {
            id: 'u',
            name: null,
            extra: env.GITHUB_TOKEN,
            contributionsCollection: {
              totalCommitContributions: 0,
              totalPullRequestContributions: 0,
              totalIssueContributions: 0,
              restrictedContributionsCount: 5,
              totalRepositoriesWithContributedCommits: 0,
              commitContributionsByRepository: [],
              contributionCalendar: { weeks: [{ contributionDays: [{ date: '2026-01-01', contributionCount: 5 }] }] }
            }
          }
        }
      })
    )
    const response = await get(path, env)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    const result: unknown = await response.json()
    expect(result).toMatchObject({
      person: { name: 'Yourname', avatar: null },
      github: { total: 0, private: 0, privateRepos: null }
    })
    expect(JSON.stringify(result)).not.toContain(env.GITHUB_TOKEN)
    expect(upstream).toHaveBeenCalledWith(
      'https://api.github.com/graphql',
      expect.objectContaining({ body: expect.stringContaining('2026-12-31') })
    )
  })
})
