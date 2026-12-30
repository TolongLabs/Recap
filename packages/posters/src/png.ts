import { TEMPLATES, type Recap } from '@recap/core'
import { initWasm, Resvg } from '@resvg/resvg-wasm'
import { POSTERS, type Plates } from './index.mjs'

let initialized: Promise<void> | undefined

function rasterize(svg: string, width: number): Uint8Array {
  const renderer = new Resvg(svg, { fitTo: { mode: 'width', value: width } })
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
  // One Last Run is drawn at 1920 x 2400 and saved at LinkedIn's 1080 x 1350.
  return rasterize(draw(recap, plates), entry.poster === 'still-building' ? 1920 : 1080)
}
