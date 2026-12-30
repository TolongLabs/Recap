import { execFile } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { mkdir, open, readFile, unlink, type FileHandle } from 'node:fs/promises'
import { release } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { openTemplates, recapSchema, TEMPLATES, type Recap } from '@recap/core'

const unsafeText = /[\p{Cc}\p{Zl}\p{Zp}\p{Bidi_Control}]/u

function options(args: string[]) {
  const { values, tokens } = parseArgs({
    args,
    tokens: true,
    options: {
      poster: { type: 'string', default: 'one-last-run' },
      template: { type: 'string' },
      name: { type: 'string' },
      out: { type: 'string', default: '.' },
      year: { type: 'string', default: '2026' },
      'no-open': { type: 'boolean' },
      json: { type: 'boolean' }
    }
  })
  const seen = new Set<string>()
  for (const token of tokens) {
    if (token.kind !== 'option' || seen.has(token.name)) return
    seen.add(token.name)
  }
  const { poster, out } = values
  if (poster !== 'one-last-run' && poster !== 'still-building') return
  const template = values.template ?? (poster === 'one-last-run' ? 'token-invaders' : 'facts-label')
  if (!TEMPLATES.some((t) => t.poster === poster && t.id === template)) return
  const year = Number(values.year)
  if (!/^\d{4}$/.test(values.year) || year < 2020 || year > 2100) return
  const name = values.name?.trim()
  if (values.name !== undefined && (!name || name.length > 40 || unsafeText.test(values.name))) return
  if (!out.trim() || unsafeText.test(resolve(out))) return
  return {
    poster,
    template,
    year,
    name,
    folder: resolve(out),
    json: values.json,
    show: !values.json && !values['no-open']
  }
}

function execute(file: string, args: string[], input?: string): Promise<string> {
  return new Promise((accept, reject) => {
    const child = execFile(
      file,
      args,
      { shell: false, maxBuffer: 16 * 1024 * 1024, encoding: 'utf8' },
      (error, stdout) => (error ? reject(error) : accept(stdout))
    )
    child.stdin?.on('error', reject)
    child.stdin?.end(input)
  })
}

async function showImage(path: string) {
  if (process.platform === 'darwin') await execute('open', [path])
  else if (process.platform === 'win32') await execute('explorer.exe', [path])
  else if (/microsoft/i.test(release())) {
    const windowsPath = await execute('wslpath', ['-w', path])
    await execute('explorer.exe', [windowsPath.trimEnd()])
  } else await execute('xdg-open', [path])
}

type Query = (document: string, variables: unknown) => Promise<unknown>

const runtime = {
  async agents(year: number): Promise<Recap['agents']> {
    const { readAgents } = await import('./agents/index.ts')
    return readAgents(year)
  },
  async habits(year: number, daily: number[]): Promise<Recap['habits']> {
    const { readHabits } = await import('./habits/index.ts')
    return readHabits(year, daily)
  },
  execute,
  async github(login: string, year: number, tz: string, query: Query): Promise<Pick<Recap, 'person' | 'github'>> {
    const { readGithub } = await import('@recap/core/github')
    return readGithub({ login, year, tz, includePrivate: true, query })
  },
  async render(recap: Recap, template: string): Promise<Uint8Array> {
    const { loadFonts, loadPlates } = await import('@recap/posters/node')
    const { renderPng } = await import('@recap/posters/png')
    loadFonts()
    const plates = loadPlates()
    const wasmBytes = await readFile(new URL('../assets/index_bg.wasm', import.meta.url))
    return await renderPng(recap, template, wasmBytes, plates)
  },
  showImage,
  print: (message: string) => console.log(message),
  warn: (message: string) => console.error(message)
}

function exists(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'EEXIST'
}

// Reserve both names before writing. A collision on either advances the pair.
async function save(folder: string, poster: string, json: string, png: Uint8Array) {
  await mkdir(folder, { recursive: true })
  for (let n = 0; ; n++) {
    const suffix = n ? `-${n}` : ''
    const dataPath = join(folder, `recap${suffix}.json`)
    const imagePath = join(folder, `recap-${poster}${suffix}.png`)
    let data: FileHandle | undefined
    let image: FileHandle | undefined
    let complete = false
    try {
      data = await open(dataPath, 'wx', 0o600)
      image = await open(imagePath, 'wx', 0o600)
      await data.writeFile(json)
      await image.writeFile(png)
      complete = true
      return { dataPath, imagePath }
    } catch (error) {
      if (!exists(error) || image) throw error
    } finally {
      await Promise.all([data?.close(), image?.close()])
      if (!complete) await Promise.all([data && unlink(dataPath), image && unlink(imagePath)])
    }
  }
}

function summary({ agents, habits, github, period }: Recap) {
  const lines: string[] = []
  if (agents) {
    const months = agents.missingMonths.map((month) =>
      new Date(Date.UTC(period.year, month - 1)).toLocaleString('en', { month: 'long', timeZone: 'UTC' })
    )
    lines.push(`Tokens: ${agents.tokens}`, `Missing months: ${months.join(', ') || 'none'}`)
    for (const agent of agents.byAgent) lines.push(`${agent.name}: ${agent.tokens} tokens`)
    for (const model of agents.byModel) lines.push(`${model.name}: ${model.tokens} tokens`)
    if (agents.costUsd !== null) lines.push(`Cost (USD): ${agents.costUsd}`)
    if (agents.subagents !== null) lines.push(`Subagents: ${agents.subagents}`)
    if (agents.bestDay) lines.push(`Best day: ${agents.bestDay.date} (${agents.bestDay.tokens} tokens)`)
  }
  if (habits) {
    for (const [key, value] of Object.entries(habits)) {
      if (typeof value === 'number') lines.push(`${key}: ${value}`)
    }
  }
  if (github) {
    lines.push(
      `Contributions: ${github.total}`,
      `Commits: ${github.commits}`,
      `Pull requests: ${github.pullRequests}`,
      `Issues: ${github.issues}`,
      `Private contributions: ${github.private}`,
      `Public repositories: ${github.publicRepos}`
    )
    if (github.privateRepos !== null) lines.push(`Private repositories: ${github.privateRepos}`)
    for (const language of github.languages) lines.push(`${language.name}: ${Math.round(language.share * 100)}%`)
    for (const tool of github.tools) lines.push(`${tool.name}: ${tool.n} projects`)
    if (github.partial) lines.push('GitHub counts are partial.')
  }
  return lines
}

export async function main(args: string[], io: typeof runtime = runtime): Promise<number> {
  let failure = 'Invalid options. Check the poster, template, name, output folder and year (2020 to 2100).'
  try {
    const config = options(args)
    if (!config) throw new Error()
    const { year, poster, template, name } = config
    let person: Recap['person'] = { name: name ?? 'You', avatar: null }
    let agents: Recap['agents'] = null
    let habits: Recap['habits'] = null
    let github: Recap['github'] = null
    if (poster === 'one-last-run') {
      failure = 'Could not count local activity. Check the agent logs and try again.'
      agents = await io.agents(year)
      if (!agents?.daily) throw new Error()
      habits = await io.habits(year, agents.daily)
    } else {
      failure = 'Install GitHub CLI from https://cli.github.com/ and run gh auth login.'
      const login = (await io.execute('gh', ['api', 'user', '--jq', '.login'])).trim()
      if (!/^(?!.*--)[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(login)) throw new Error()
      failure = 'Could not count GitHub activity. Check GitHub CLI access and try again.'
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const result = await io.github(login, year, tz, async (document, variables) => {
        const input = JSON.stringify({ query: document, variables })
        const output = await io.execute('gh', ['api', 'graphql', '--input', '-'], input)
        const envelope: unknown = JSON.parse(output)
        return envelope
      })
      person = { ...result.person, name: name ?? result.person.name }
      github = result.github
    }
    failure = 'The activity data failed validation.'
    const now = new Date()
    const end = year === now.getFullYear() ? now : new Date(year, 11, 31)
    const to = [year, String(end.getMonth() + 1).padStart(2, '0'), String(end.getDate()).padStart(2, '0')].join('-')
    const label = `1 Jan – ${end.getDate()} ${end.toLocaleString('en', { month: 'short' })} ${year}`
    const recap = recapSchema.parse({
      version: 1,
      sample: false,
      person,
      agents,
      habits,
      github,
      period: { year, from: `${year}-01-01`, to, label }
    })
    failure = 'This template needs more activity data. Try another template or year.'
    if (!openTemplates(recap).includes(template)) throw new Error()
    failure = 'Could not render the poster.'
    const json = JSON.stringify(recap, null, 2)
    const png = await io.render(recap, template)
    failure = 'Could not save the recap. Check the output folder and available space.'
    const { dataPath, imagePath } = await save(config.folder, poster, json + '\n', png)
    io.print(config.json ? json : [...summary(recap), dataPath, imagePath].join('\n'))
    if (config.show) {
      try {
        await io.showImage(imagePath)
      } catch {
        io.warn('The poster was saved. Open the PNG manually.')
      }
    }
    return 0
  } catch {
    io.warn(failure)
    return 1
  }
}

function isEntry() {
  if (typeof import.meta.main === 'boolean') return import.meta.main
  // Earlier Node 22 releases lack import.meta.main. npx may use a symlink.
  try {
    return process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
  } catch {
    return false
  }
}

if (isEntry()) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code
  })
}
