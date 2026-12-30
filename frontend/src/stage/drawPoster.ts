import type { Recap } from '@recap/core'
import campus from '../../../packages/posters/assets/plates/campus.jpg?url'
import cockpit from '../../../packages/posters/assets/plates/cockpit.jpg?url'
import glass from '../../../packages/posters/assets/plates/glass.png?url'

const fonts = import.meta.glob<string>('../../../packages/posters/assets/fonts/*.ttf', {
  eager: true,
  query: '?url',
  import: 'default'
})

async function asset(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Could not load the poster artwork or fonts.')
  return response
}

async function plate(url: string) {
  const blob = await (await asset(url)).blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function load() {
  const { FONT_FILES, setFont, POSTERS } = await import('@recap/posters')
  const loading = Object.entries(FONT_FILES).map(async ([key, name]) => {
    const url = fonts[`../../../packages/posters/assets/fonts/${name}.ttf`]
    if (!url) throw new Error(`Missing poster font: ${name}`)
    setFont(key, await (await asset(url)).arrayBuffer())
  })
  const [campusData, cockpitData, glassData] = await Promise.all([
    plate(campus),
    plate(cockpit),
    plate(glass),
    Promise.all(loading)
  ])
  return { POSTERS, plates: { campus: campusData, cockpit: cockpitData, glass: glassData } }
}

let assets: ReturnType<typeof load> | undefined

export async function drawPoster(id: string, recap: Recap): Promise<string> {
  assets ??= load().catch((error) => {
    assets = undefined
    throw error
  })
  const { POSTERS, plates } = await assets
  const draw = POSTERS[id]
  if (!draw || !Object.hasOwn(POSTERS, id)) throw new Error('Unknown poster template.')
  return draw(recap, plates)
}
