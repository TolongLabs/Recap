import { TEMPLATES, type Recap } from '@recap/core'
import { initWasm, Resvg } from '@resvg/resvg-wasm'
import { POSTERS, type Plates } from './index.mjs'

let initialized: Promise<void> | undefined

function rasterize(svg: string): Uint8Array {
  const renderer = new Resvg(svg)
  try {
    const image = renderer.render()
    try {
      return image.asPng()
    } finally {
      image.free()
    }
  } finally {
    renderer.free()
  }
}

function base64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 16384) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 16384))
  }
  return btoa(binary)
}

export async function renderPng(
  recap: Recap,
  template: string,
  wasm: BufferSource | Response | URL,
  plates: Plates
): Promise<Uint8Array> {
  const entry = TEMPLATES.find(({ id }) => id === template)
  const draw = POSTERS[template]
  if (!entry || !draw) throw new Error('Unknown template')
  if (recap.sample !== false) throw new Error('Cannot export a sample poster')
  if (!entry.ready(recap)) throw new Error('Template is locked')

  const localImage = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/
  for (const uri of [plates.cockpit, plates.glass, plates.campus, recap.person.avatar]) {
    if (uri !== null && !localImage.test(uri)) throw new Error('Expected a local image')
  }

  await (initialized ??= initWasm(wasm))
  const png = rasterize(draw(recap, plates))
  if (entry.poster === 'still-building') return png

  return rasterize(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350"><image width="1080" height="1350" href="data:image/png;base64,${base64(png)}"/></svg>`
  )
}
