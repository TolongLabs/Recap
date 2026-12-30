import { describe, expect, it } from 'vitest'
import worker from './index.ts'

const get = (path: string, env = {}) => worker.fetch(new Request(`https://recap.test${path}`), env)

describe('worker', () => {
  it('reports health without showing the token', async () => {
    const text = await get('/api/health', { GITHUB_TOKEN: 'not-a-real-token' }).text()
    expect(JSON.parse(text)).toEqual({ ok: true, github: true })
    expect(text).not.toContain('not-a-real-token')
  })

  it('answers an unknown route with 404', () => {
    expect(get('/api/nope').status).toBe(404)
  })
})
