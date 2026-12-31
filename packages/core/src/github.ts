import { z } from 'zod'
import { githubSchema, type Recap } from './recap.ts'

type Github = NonNullable<Recap['github']>
type Options = {
  login: string
  year: number
  tz: string
  includePrivate?: boolean
  query: (document: string, variables: Record<string, unknown>) => Promise<unknown>
}

export function validGithubInput(login: string, tz: string): boolean {
  if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(login) || !/^[\w/+-]+$/.test(tz) || /^[+-]/.test(tz))
    return false
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

const overview = `query Overview($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login) {
    id name
    contributionsCollection(from:$from,to:$to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      restrictedContributionsCount totalRepositoriesWithContributedCommits
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
      commitContributionsByRepository(maxRepositories:50) {
        repository { id isPrivate }
        contributions(first:100) { nodes { occurredAt commitCount } pageInfo { hasNextPage } }
      }
    }
  }
}`

const outcomes = {
  pulls: 'pullRequestContributions',
  issues: 'issueContributions'
}
function outcomeQuery(kind: keyof typeof outcomes) {
  const selection = kind === 'pulls' ? 'pullRequest { merged mergedAt mergedBy { login }' : 'issue { closed'
  return `query Outcomes($login:String!, $from:DateTime!, $to:DateTime!, $after:String) {
    user(login:$login) { contributionsCollection(from:$from,to:$to) {
      events: ${outcomes[kind]}(first:100,after:$after) {
        nodes { occurredAt item: ${selection} repository { isPrivate } } }
        pageInfo { hasNextPage endCursor }
      }
    } }
  }`
}

const details = `query Details($ids:[ID!]!, $author:ID!, $since:GitTimestamp!, $until:GitTimestamp!, $first:Int!) {
  nodes(ids:$ids) { ... on Repository {
    id isPrivate
    languages(first:100,orderBy:{field:SIZE,direction:DESC}) { totalSize edges { size node { name } } }
    npm: object(expression:"HEAD:package.json") { ... on Blob { text isTruncated } }
    python: object(expression:"HEAD:requirements.txt") { ... on Blob { text isTruncated } }
    project: object(expression:"HEAD:pyproject.toml") { ... on Blob { text isTruncated } }
    defaultBranchRef { target { ... on Commit {
      history(first:$first,author:{id:$author},since:$since,until:$until) {
        nodes { committedDate message }
      }
    } } }
  } }
}`

const count = z.int().nonnegative()
const stamp = z.iso.datetime({ offset: true })
const repository = z.object({ id: z.string(), isPrivate: z.boolean() })
const envelope = z.object({
  data: z.unknown(),
  errors: z.array(z.object({ type: z.string().optional(), path: z.array(z.unknown()).optional() })).optional()
})
const profile = z.object({
  user: z
    .object({
      id: z.string(),
      name: z.string().nullable(),
      contributionsCollection: z.object({
        totalCommitContributions: count,
        totalPullRequestContributions: count,
        totalIssueContributions: count,
        restrictedContributionsCount: count,
        totalRepositoriesWithContributedCommits: count,
        contributionCalendar: z.object({
          weeks: z.array(
            z.object({ contributionDays: z.array(z.object({ date: z.iso.date(), contributionCount: count })) })
          )
        }),
        commitContributionsByRepository: z.array(
          z.object({
            repository,
            contributions: z.object({
              nodes: z.array(z.object({ occurredAt: stamp, commitCount: count })),
              pageInfo: z.object({ hasNextPage: z.boolean() })
            })
          })
        )
      })
    })
    .nullable()
})
const visibility = repository.pick({ isPrivate: true })
const eventPage = z.object({
  user: z.object({
    contributionsCollection: z.object({
      events: z.object({
        nodes: z.array(
          z.object({
            occurredAt: stamp,
            item: z.object({
              repository: visibility,
              merged: z.boolean().optional(),
              mergedAt: stamp.nullish(),
              mergedBy: z.object({ login: z.string() }).nullish(),
              closed: z.boolean().optional()
            })
          })
        ),
        pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() })
      })
    })
  })
})
const blob = z.object({ text: z.string().nullable(), isTruncated: z.boolean() }).nullish()
const batch = z.object({
  nodes: z.array(
    repository
      .extend({
        languages: z
          .object({
            totalSize: count,
            edges: z.array(z.object({ size: count, node: z.object({ name: z.string().min(1).max(40) }) }))
          })
          .nullable(),
        npm: blob,
        python: blob,
        project: blob,
        defaultBranchRef: z
          .object({
            target: z
              .object({
                history: z
                  .object({ nodes: z.array(z.object({ committedDate: stamp, message: z.string() })) })
                  .optional()
              })
              .nullable()
          })
          .nullable()
      })
      .nullable()
  )
})
type Repo = NonNullable<z.infer<typeof batch>['nodes'][number]>

const catalog: Record<Github['tools'][number]['line'], Record<string, string>> = {
  interface: { react: 'React', vite: 'Vite', tailwindcss: 'Tailwind', next: 'Next.js', vue: 'Vue', svelte: 'Svelte' },
  quality: {
    vitest: 'Vitest',
    playwright: 'Playwright',
    '@playwright/test': 'Playwright',
    zod: 'Zod',
    '@biomejs/biome': 'Biome',
    eslint: 'ESLint',
    jest: 'Jest'
  },
  python: {
    fastapi: 'FastAPI',
    pytest: 'Pytest',
    pydantic: 'Pydantic',
    django: 'Django',
    flask: 'Flask',
    numpy: 'NumPy'
  },
  platform: {
    pg: 'Postgres',
    postgres: 'Postgres',
    psycopg: 'Postgres',
    sqlite3: 'SQLite',
    'better-sqlite3': 'SQLite',
    wrangler: 'Cloudflare',
    docker: 'Docker'
  }
}

function dependencies(repo: Repo) {
  const names = new Set<string>()
  if (repo.npm?.text && !repo.npm.isTruncated) {
    try {
      const manifest: unknown = JSON.parse(repo.npm.text)
      const fields = z.record(z.string(), z.unknown()).parse(manifest)
      for (const key of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
        const group = fields[key]
        if (group && typeof group === 'object' && !Array.isArray(group))
          for (const name of Object.keys(group)) names.add(name)
      }
    } catch {
      /* Ignore broken manifests. */
    }
  }
  function requirement(line: string) {
    const name = /^\s*([\w.-]+)(?=\s*(?:$|[\[<>=!~;@#]))/.exec(line)?.[1]
    if (name) names.add(name.toLowerCase())
  }
  if (!repo.python?.isTruncated) repo.python?.text?.split(/\r?\n/).forEach(requirement)
  if (!repo.project?.isTruncated) {
    let section = ''
    let list = false
    for (const raw of repo.project?.text?.split(/\r?\n/) ?? []) {
      const line = raw.split('#')[0]?.trim() ?? ''
      if (line.startsWith('[')) {
        section = line
        list = false
      }
      if (/^\[tool\.poetry(?:\.group\.[\w-]+)?\.(?:dev-)?dependencies\]$/.test(section)) requirement(line)
      if (
        (section === '[project]' && /^dependencies\s*=\s*\[/.test(line)) ||
        (['[dependency-groups]', '[project.optional-dependencies]'].includes(section) && /=\s*\[/.test(line))
      )
        list = true
      if (list) {
        for (const match of line.matchAll(/["']([^"']+)["']/g)) if (match[1]) requirement(match[1])
        if (line.endsWith(']')) list = false
      }
    }
  }
  return names
}

function median(values: number[]) {
  values.sort((a, b) => a - b)
  const low = values[Math.floor((values.length - 1) / 2)]
  const high = values[Math.floor(values.length / 2)]
  return low === undefined || high === undefined ? null : (low + high) / 2
}

/** Cloudflare allows 50 requests for one visit. */
const CALLS = 48
/** Chains of pages read at the same time for each kind of event. */
const CHAINS = 6

/** Splits the year into ranges of whole days that hold about the same activity. */
function split(daily: number[], parts: number): [first: number, last: number][] {
  const total = daily.reduce((sum, n) => sum + n, 0)
  const ranges: [number, number][] = []
  let first = 0
  let seen = 0
  daily.forEach((n, i) => {
    seen += n
    if (i === daily.length - 1 || (ranges.length < parts - 1 && seen >= (total * (ranges.length + 1)) / parts)) {
      ranges.push([first, i])
      first = i + 1
    }
  })
  return ranges
}

class MissingUser extends Error {}

export async function readGithub(options: Options): Promise<{ person: Recap['person']; github: Github }> {
  const { login, year, tz } = options
  if (!validGithubInput(login, tz) || !Number.isInteger(year) || year < 2020 || year > 2100)
    throw new Error('bad_login')
  try {
    return await collect(options)
  } catch (error) {
    throw new Error(error instanceof MissingUser ? 'no_user' : 'github_down')
  }
}

async function collect({ login, year, tz, query, includePrivate = false }: Options) {
  const range = { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` }
  let calls = 0
  let partial = false
  async function request(document: string, variables: Record<string, unknown>) {
    if (++calls >= CALLS) partial = true
    if (calls > CALLS) throw new Error()
    const { data, errors } = envelope.parse(await query(document, variables))
    if (
      errors?.length &&
      !(
        document === overview &&
        errors.every((e) => e.type === 'NOT_FOUND' && e.path?.[0] === 'user' && e.path.length === 1) &&
        z.object({ user: z.null() }).safeParse(data).success
      )
    )
      throw new Error()
    return data
  }
  const { user } = profile.parse(await request(overview, range))
  if (!user) throw new MissingUser()
  const c = user.contributionsCollection
  const start = Date.UTC(year, 0, 1)
  const day = 86400000
  const daily = Array<number>((Date.UTC(year + 1, 0, 1) - start) / day).fill(0)
  const visible = daily.slice()
  const index = (date: string) => Math.floor((Date.parse(date) - start) / day)
  for (const week of c.contributionCalendar.weeks) {
    for (const entry of week.contributionDays) {
      const i = index(entry.date)
      if (i >= 0 && i < daily.length) daily[i] = entry.contributionCount
    }
  }

  let hidden = c.restrictedContributionsCount > 0
  let privateCommits = 0
  let visibleCommits = 0
  const repos = []
  for (const group of c.commitContributionsByRepository) {
    const repo = group.repository
    if (repo.isPrivate && !includePrivate) {
      hidden = true
      continue
    }
    let weight = 0
    for (const entry of group.contributions.nodes) {
      const i = index(entry.occurredAt)
      if (i < 0 || i >= daily.length) continue
      visible[i] = (visible[i] ?? 0) + entry.commitCount
      weight += entry.commitCount
    }
    if (group.contributions.pageInfo.hasNextPage) partial = true
    visibleCommits += weight
    if (repo.isPrivate) privateCommits += weight
    if (weight) repos.push({ ...repo, weight })
  }
  repos.sort((a, b) => b.weight - a.weight)
  if (
    c.commitContributionsByRepository.length >= 50 ||
    c.totalRepositoriesWithContributedCommits > c.commitContributionsByRepository.length
  )
    partial = true
  const top = repos.slice(0, 50)
  const privateRepos = top.filter((r) => r.isPrivate).length
  let merged = 0,
    closed = 0,
    self = 0
  let knownMerger = true
  const minutes: number[] = []
  async function outcomesFor(kind: keyof typeof outcomes, expected: number) {
    let privateEvents = 0
    let seen = 0,
      accepted = 0
    async function chain([first, last]: [number, number]) {
      const from = new Date(start + first * day).toISOString()
      const to = new Date(start + (last + 1) * day - 1000).toISOString()
      let after: string | null = null
      // No await between this check and the count in request(), so parallel chains share one limit.
      while (calls < CALLS) {
        const data: unknown = await request(outcomeQuery(kind), { login, from, to, after })
        const { nodes, pageInfo } = eventPage.parse(data).user.contributionsCollection.events
        seen += nodes.length
        for (const { item, occurredAt } of nodes) {
          const i = index(occurredAt)
          if (i < 0 || i >= daily.length) continue
          if (item.repository.isPrivate && !includePrivate) {
            hidden = true
            continue
          }
          if (item.repository.isPrivate) privateEvents++
          visible[i] = (visible[i] ?? 0) + 1
          accepted++
          if (kind === 'issues') {
            if (item.closed === undefined) throw new Error()
            if (item.closed) closed++
          } else {
            if (item.merged === undefined) throw new Error()
            if (!item.merged) continue
            merged++
            if (!item.mergedBy) knownMerger = false
            else if (item.mergedBy.login.toLowerCase() === login.toLowerCase()) self++
            if (item.mergedAt && Date.parse(item.mergedAt) >= Date.parse(occurredAt))
              minutes.push((Date.parse(item.mergedAt) - Date.parse(occurredAt)) / 60000)
          }
        }
        if (!pageInfo.hasNextPage) {
          return true
        }
        if (!pageInfo.endCursor || pageInfo.endCursor === after) throw new Error()
        after = pageInfo.endCursor
      }
      return false
    }
    const parts = Math.min(CHAINS, Math.ceil(expected / 150))
    const finished = expected === 0 || (await Promise.all(split(daily, parts).map(chain))).every(Boolean)
    const complete = finished && seen === expected
    if (!complete) partial = true
    return { accepted, privateEvents, complete }
  }
  // Bound the whole response: about 1,000 commits, however they spread over the repositories.
  const plan: { slice: typeof top; first: number }[] = []
  for (let offset = 0, planned = 0; offset < top.length && planned < 1000;) {
    const remaining = 1000 - planned
    const first = Math.min(100, remaining)
    const slice = top.slice(offset, offset + Math.min(5, Math.floor(remaining / first)))
    offset += slice.length
    planned += slice.reduce((sum, repo) => sum + Math.min(first, repo.weight), 0)
    plan.push({ slice, first })
  }
  const [pulls, issues, pages] = await Promise.all([
    outcomesFor('pulls', c.totalPullRequestContributions),
    outcomesFor('issues', c.totalIssueContributions),
    Promise.all(
      plan.map(async ({ slice, first }) =>
        batch.parse(
          await request(details, {
            ids: slice.map((r) => r.id),
            author: user.id,
            since: range.from,
            until: range.to,
            first
          })
        )
      )
    )
  ])

  // Restricted calendar entries have no public daily breakdown. Rebuild from visible events.
  const filtered = hidden && !includePrivate
  if (filtered) partial = true
  const days = filtered ? visible : daily
  const clock = new Intl.DateTimeFormat('en', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' })
  const hours = Array<number>(24).fill(0)
  let sampled = 0,
    night = 0,
    cosigned = 0,
    languageWeight = 0
  const weights = new Map<string, number>()
  const tools = new Map<string, Github['tools'][number]>()
  for (const [i, { slice, first }] of plan.entries()) {
    const { nodes } = pages[i]!
    for (const repo of slice) {
      const node = nodes.find((n) => n?.id === repo.id)
      if (!node || node.isPrivate !== repo.isPrivate) {
        partial = true
        continue
      }
      const history = node.defaultBranchRef?.target?.history?.nodes ?? []
      if (history.length >= first || history.length < repo.weight) partial = true
      for (const commit of history.slice(0, Math.min(first, 1000 - sampled))) {
        const i = index(commit.committedDate)
        if (i < 0 || i >= daily.length) continue
        sampled++
        const hour = Number(clock.format(Date.parse(commit.committedDate)))
        hours[hour] = (hours[hour] ?? 0) + 1
        if (hour >= 22 || hour < 4) night++
        if (
          /^co-authored-by:[ \t]*[^\r\n]*\b(?:claude|copilot|codex|gemini|cursor|chatgpt|openai|devin)\b/im.test(
            commit.message
          )
        )
          cosigned++
      }
      if (node.npm?.isTruncated || node.python?.isTruncated || node.project?.isTruncated) partial = true
      if (node.languages?.totalSize && repo.weight) {
        languageWeight += repo.weight
        for (const { size, node: language } of node.languages.edges) {
          weights.set(
            language.name,
            (weights.get(language.name) ?? 0) + (repo.weight * size) / node.languages.totalSize
          )
        }
      }
      const names = dependencies(node)
      const found = new Set<string>()
      for (const line of ['interface', 'quality', 'python', 'platform'] as const) {
        for (const [key, name] of Object.entries(catalog[line])) {
          if (!names.has(key) || found.has(name)) continue
          found.add(name)
          tools.set(name, { name, line, n: (tools.get(name)?.n ?? 0) + 1 })
        }
      }
    }
  }
  const languages = Array.from(weights, ([name, weight]) => ({ name, share: weight / languageWeight }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 20)
  const shape =
    sampled && pulls.complete && issues.complete && pulls.accepted && issues.accepted
      ? {
          merged: merged / pulls.accepted,
          closed: closed / issues.accepted,
          active: days.filter(Boolean).length / days.length,
          cosigned: cosigned / sampled,
          night: night / sampled
        }
      : null
  const github = githubSchema.parse({
    total: days.reduce((sum, n) => sum + n, 0),
    daily: days,
    // Visible private work is already in the collection totals. Show it once,
    // in the private category, without disclosing a repository name.
    commits: filtered ? visibleCommits : c.totalCommitContributions - privateCommits,
    pullRequests: filtered ? pulls.accepted : c.totalPullRequestContributions - pulls.privateEvents,
    issues: filtered ? issues.accepted : c.totalIssueContributions - issues.privateEvents,
    private: includePrivate
      ? c.restrictedContributionsCount + privateCommits + pulls.privateEvents + issues.privateEvents
      : 0,
    publicRepos: top.length - privateRepos,
    privateRepos: includePrivate ? privateRepos : null,
    selfMerged: pulls.complete && merged && knownMerger ? self / merged : null,
    medianMergeMinutes: pulls.complete && minutes.length === merged ? median(minutes) : null,
    peakHour: sampled ? hours.indexOf(Math.max(...hours)) : null,
    shape,
    languages,
    tools: [...tools.values()].sort((a, b) => b.n - a.n),
    partial: partial || sampled >= 1000
  })
  return { person: { name: user.name?.trim().slice(0, 40) || login, avatar: null }, github }
}
