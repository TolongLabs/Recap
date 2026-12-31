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

export type Art = { large: string; small: string }

const toUrl = (canvas: HTMLCanvasElement) =>
  new Promise<string>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('Could not draw the poster.'))),
      'image/webp',
      0.92
    )
  )

function paint(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')!
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(source, 0, 0, width, height)
  return canvas
}

/** Draws once and keeps two images. Moving the drawing itself would redraw every shape on every frame. */
export async function drawArt(id: string, recap: Recap): Promise<Art> {
  const url = URL.createObjectURL(new Blob([await drawPoster(id, recap)], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const tall = image.naturalHeight > image.naturalWidth
    const large = tall ? paint(image, 1080, 1350) : paint(image, 1600, 900)
    const small = tall ? paint(large, 240, 300) : paint(large, 320, 180)
    return { large: await toUrl(large), small: await toUrl(small) }
  } finally {
    URL.revokeObjectURL(url)
  }
}
