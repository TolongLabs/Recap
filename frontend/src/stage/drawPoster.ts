import type { Recap } from '@recap/core'

/** Loads the templates, fonts and plates on first use, so the hero never waits for them. */
export async function drawPoster(id: string, recap: Recap): Promise<string> {
  const [{ POSTERS }, { loadBrowserAssets }] = await Promise.all([
    import('@recap/posters'),
    import('@recap/posters/browser')
  ])
  const plates = await loadBrowserAssets()
  const draw = Object.hasOwn(POSTERS, id) ? POSTERS[id] : undefined
  if (!draw) throw new Error('Unknown poster template.')
  return draw(recap, plates)
}
