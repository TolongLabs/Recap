/// <reference types="vite/client" />
import wasmPath from '@resvg/resvg-wasm/index_bg.wasm?url'
import { FONT_FILES, setFont, type Plates } from './index.mjs'

export const wasmUrl = new URL(wasmPath, location.href)

const fonts = import.meta.glob<string>('../assets/fonts/*.ttf', { eager: true, query: '?url', import: 'default' })
const plates = import.meta.glob<string>('../assets/plates/*.{jpg,png}', {
  eager: true,
  query: '?url',
  import: 'default'
})

async function asset(url: string | undefined): Promise<ArrayBuffer> {
  if (!url) throw new Error('Missing poster asset')
  const response = await fetch(url, { mode: 'same-origin' })
  if (!response.ok) throw new Error('Could not load poster asset')
  return response.arrayBuffer()
}

async function plate(file: string, type: string): Promise<string> {
  const bytes = await asset(plates[`../assets/plates/${file}`])
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Invalid poster image'))
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(new Blob([bytes], { type }))
  })
}

async function load(): Promise<Plates> {
  const [faces, cockpit, glass, campus] = await Promise.all([
    Promise.all(
      Object.entries(FONT_FILES).map(async ([key, file]) => {
        const bytes = await asset(fonts[`../assets/fonts/${file}.ttf`])
        return { key, bytes }
      })
    ),
    plate('cockpit.jpg', 'image/jpeg'),
    plate('glass.png', 'image/png'),
    plate('campus.jpg', 'image/jpeg')
  ])
  // Fallback glyphs depend on registration order. Match the disk loader.
  for (const { key, bytes } of faces) setFont(key, bytes)
  return { cockpit, glass, campus }
}

let assets: Promise<Plates> | undefined
export function loadBrowserAssets(): Promise<Plates> {
  return (assets ??= load().catch((error: unknown) => {
    assets = undefined
    throw error
  }))
}
