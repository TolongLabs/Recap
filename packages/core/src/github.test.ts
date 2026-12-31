import { expect, it, vi } from 'vitest'
import { readGithub } from './github.ts'

const input = { login: 'Yourname', year: 2026, tz: 'Asia/Kuala_Lumpur' }
const occurredAt = '2026-01-01T00:00:00Z'
const marker = 'unlisted-marker'
function group(id: string, commitCount: number, isPrivate = false) {
  return {
    repository: { id, isPrivate },
    contributions: { nodes: [{ occurredAt, commitCount }], pageInfo: { hasNextPage: false } }
  }
}
function overview(groups: ReturnType<typeof group>[], pulls = 0, issues = 0) {
  const commits = groups.reduce((sum, g) => sum + (g.contributions.nodes[0]?.commitCount ?? 0), 0)
  return {
    data: {
      user: {
        id: 'author',
        name: 'Yourname',
        extra: marker,
        contributionsCollection: {
          totalCommitContributions: commits,
          totalPullRequestContributions: pulls,
          totalIssueContributions: issues,
          restrictedContributionsCount: 0,
          totalRepositoriesWithContributedCommits: groups.length,
          commitContributionsByRepository: groups,
          contributionCalendar: {
            weeks: [
              {
                contributionDays: [
                  { date: '2025-12-31', contributionCount: 9 },
                  { date: '2026-01-01', contributionCount: commits + pulls + issues },
                  { date: '2026-12-31', contributionCount: 1 },
                  { date: '2027-01-01', contributionCount: 4 }
                ]
              }
            ]
          }
        }
      }
    }
  }
}
function detail(id: string, n: number, isPrivate = false) {
  return {
    id,
    isPrivate,
    languages: {
      totalSize: 4,
      edges: [
        { size: id === 'a' ? 3 : 1, node: { name: 'Python' } },
        { size: id === 'a' ? 1 : 3, node: { name: 'Go' } }
      ]
    },
    npm: {
      text: JSON.stringify({
        dependencies: { react: '1', [marker]: '2' },
        devDependencies: { react: '2' },
        scripts: { vite: 'vite' }
      }),
      isTruncated: false
    },
    python: { text: 'pytest==1\n# django', isTruncated: false },
    project: { text: '[project]\ndependencies = ["pytest", "fastapi>=2"]', isTruncated: false },
    defaultBranchRef: {
      target: {
        history: {
          nodes: Array.from({ length: n }, (_, i) => ({
            committedDate: i ? '2026-01-01T20:00:00Z' : '2026-01-01T14:00:00Z',
            message: i ? marker : 'Co-authored-by: Claude <bot@example.invalid>'
          }))
        }
      }
    }
  }
}
function page(items: unknown[], cursor: string | null = null) {
  return {
    data: {
      user: {
        contributionsCollection: {
          events: {
            nodes: items.map((item) => ({ occurredAt, item })),
            pageInfo: { hasNextPage: cursor !== null, endCursor: cursor }
          }
        }
      }
    }
  }
}
const repository = { isPrivate: false }
const pull = { repository, merged: true, mergedAt: '2026-01-01T00:10:00Z', mergedBy: { login: 'yourname' } }

it('counts exact year outcomes, local hours, per-repo tools and commit-weighted languages', async () => {
  const query = vi
    .fn()
    .mockResolvedValueOnce(overview([group('b', 1), group('a', 3)], 3, 2))
    .mockResolvedValueOnce(
      page([
        pull,
        { ...pull, mergedAt: '2026-01-01T00:40:00Z', mergedBy: { login: 'Another' } },
        { repository, merged: false }
      ])
    )
    .mockResolvedValueOnce(
      page([
        { repository, closed: true },
        { repository, closed: false }
      ])
    )
    .mockResolvedValueOnce({ data: { nodes: [detail('a', 3), detail('b', 1)] } })
  const result = await readGithub({ ...input, query })
  expect(query).toHaveBeenNthCalledWith(1, expect.stringContaining('contributionsCollection'), {
    login: input.login,
    from: occurredAt,
    to: '2026-12-31T23:59:59Z'
  })
  expect(query).toHaveBeenNthCalledWith(
    4,
    expect.stringContaining('author:{id:$author}'),
    expect.objectContaining({ author: 'author', ids: ['a', 'b'], first: 100 })
  )
  expect(result).toEqual({
    person: { name: 'Yourname', avatar: null },
    github: {
      total: 10,
      commits: 4,
      pullRequests: 3,
      issues: 2,
      private: 0,
      publicRepos: 2,
      privateRepos: null,
      daily: [9, ...Array<number>(363).fill(0), 1],
      partial: false,
      peakHour: 4,
      medianMergeMinutes: 25,
      selfMerged: 0.5,
      shape: { merged: 2 / 3, closed: 0.5, active: 2 / 365, cosigned: 0.5, night: 0.5 },
      languages: [
        { name: 'Python', share: 0.625 },
        { name: 'Go', share: 0.375 }
      ],
      tools: [
        { name: 'React', line: 'interface', n: 2 },
        { name: 'FastAPI', line: 'python', n: 2 },
        { name: 'Pytest', line: 'python', n: 2 }
      ]
    }
  })
})

it.each([false, true])('keeps private names out with includePrivate=%s', async (includePrivate) => {
  const query = vi
    .fn()
    .mockResolvedValueOnce(overview([group(marker, 2, true), group('a', 1)], 1, 1))
    .mockResolvedValueOnce(page([{ ...pull, repository: { isPrivate: true } }]))
    .mockResolvedValueOnce(page([{ closed: true, repository: { isPrivate: true } }]))
    .mockResolvedValueOnce({ data: { nodes: [detail('a', 1), detail(marker, 2, true)] } })
  const result = await readGithub({ ...input, query, includePrivate })
  expect(JSON.stringify(result)).not.toContain(marker)
  expect(result.github).toMatchObject(
    includePrivate
      ? { private: 4, privateRepos: 1, commits: 1, pullRequests: 0, issues: 0, total: 6 }
      : {
          private: 0,
          privateRepos: null,
          commits: 1,
          total: 1,
          pullRequests: 0,
          issues: 0,
          shape: null,
          selfMerged: null,
          medianMergeMinutes: null
        }
  )
  if (!includePrivate)
    expect(query).toHaveBeenLastCalledWith(expect.any(String), expect.objectContaining({ ids: ['a'] }))
})

it('leaves unavailable statistics null and aligns leap days', async () => {
  const { github } = await readGithub({ ...input, year: 2024, query: async () => overview([]) })
  expect(github.daily).toHaveLength(366)
  expect(github).toMatchObject({
    shape: null,
    peakHour: null,
    medianMergeMinutes: null,
    selfMerged: null,
    languages: [],
    tools: []
  })
})

it.each([
  [50, 1, 50],
  [51, 1, 50],
  [1, 100, 1],
  [20, 50, 20],
  [12, 100, 10],
  [20, 71, 15]
])('bounds %i repositories of %i commits', async (n, size, expected) => {
  const groups = Array.from({ length: n }, (_, i) => group(String(i), size))
  let requested = 0,
    read = 0
  const { github } = await readGithub({
    ...input,
    query: async (_, vars) => {
      if (!Array.isArray(vars.ids)) return overview(groups)
      const first = Number(vars.first)
      expect(first).toBeLessThanOrEqual(100)
      requested += vars.ids.length
      read += vars.ids.length * Math.min(size, first)
      return { data: { nodes: vars.ids.map((id: unknown) => detail(String(id), Math.min(size, first))) } }
    }
  })
  expect(requested).toBe(expected)
  expect(read).toBe(Math.min(1000, expected * size))
  expect(github.partial).toBe(true)
})

it('keeps missing merge time and actor unknown across pages', async () => {
  const query = vi
    .fn()
    .mockResolvedValueOnce(overview([], 2))
    .mockResolvedValueOnce(page([pull], 'next'))
    .mockResolvedValueOnce(page([{ ...pull, mergedAt: null, mergedBy: null }]))
  const { github } = await readGithub({ ...input, query })
  expect(query).toHaveBeenLastCalledWith(
    expect.stringContaining('pullRequestContributions'),
    expect.objectContaining({ after: 'next' })
  )
  expect(github).toMatchObject({ medianMergeMinutes: null, selfMerged: null, shape: null })
})

it('stops at call 48 even with more outcome pages', async () => {
  let calls = 0
  const { github } = await readGithub({
    ...input,
    query: async (document) => {
      calls++
      if (document.includes('query Overview')) return overview([group('a', 1)], 4000)
      if (document.includes('query Details')) return { data: { nodes: [detail('a', 1)] } }
      return page(Array(100).fill(pull), String(calls))
    }
  })
  expect(calls).toBe(48)
  expect(github).toMatchObject({ partial: true, shape: null, medianMergeMinutes: null, selfMerged: null })
})

it('reads a busy year side by side, and each day once', async () => {
  const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10))
  const busy = overview([], 730)
  busy.data.user.contributionsCollection.contributionCalendar.weeks = [
    { contributionDays: days.map((date) => ({ date, contributionCount: 2 })) }
  ]
  let open = 0
  let most = 0
  const { github } = await readGithub({
    ...input,
    query: async (document, { from, to, after }) => {
      if (document.includes('query Overview')) return busy
      most = Math.max(most, ++open)
      await new Promise((resolve) => setTimeout(resolve, 2))
      open--
      const events = days
        .filter((date) => date >= String(from).slice(0, 10) && date <= String(to).slice(0, 10))
        .flatMap((date) => [date, date])
      const skip = Number(after ?? 0)
      const result = page(
        events.slice(skip, skip + 100).map(() => pull),
        skip + 100 < events.length ? String(skip + 100) : null
      )
      result.data.user.contributionsCollection.events.nodes.forEach((node, i) => {
        node.occurredAt = `${events[skip + i]}T09:00:00Z`
      })
      return result
    }
  })
  expect(most).toBe(5)
  expect(github).toMatchObject({ total: 730, pullRequests: 730, selfMerged: 1, partial: false })
})

it('discards transport and GraphQL error details', async () => {
  for (const query of [
    async () => {
      throw new Error(marker)
    },
    async () => ({ errors: [{ message: marker }], data: { user: null } }),
    async () => ({ data: marker })
  ]) {
    await expect(readGithub({ ...input, query })).rejects.toThrow(/^github_down$/)
  }
})
