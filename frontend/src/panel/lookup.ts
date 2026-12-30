import { githubSchema, recapSchema, type Recap } from '@recap/core'

const responseSchema = recapSchema.pick({ person: true }).extend({ github: githubSchema })
const errors: Record<number, string> = {
  400: 'Enter a GitHub username with up to 39 letters or digits and single hyphens between them.',
  404: 'GitHub could not find that user, so check the spelling and try again.',
  429: 'Wait a minute before looking up another username.',
  503: 'GitHub is unavailable, so try again later or use Command on a computer.'
}

type Result = { person: Recap['person']; github: NonNullable<Recap['github']> } | { message: string }

export async function lookupUser(login: string, signal: AbortSignal): Promise<Result> {
  login = login.trim()
  if (!/^[a-z0-9](?:-?[a-z0-9]){0,38}$/i.test(login) || login.length > 39) return { message: errors[400]! }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    new Intl.DateTimeFormat('en', { timeZone: tz })
    const response = await fetch(`/api/github/${login}?tz=${encodeURIComponent(tz)}`, { signal })
    if (!response.ok) return { message: errors[response.status] ?? errors[503]! }
    return responseSchema.parse(await response.json())
  } catch {
    return { message: errors[503]! }
  }
}
