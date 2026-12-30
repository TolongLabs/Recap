import type { PosterId, Recap } from '@recap/core'
import { drawPoster } from './stage/drawPoster.ts'

export const POSTER = {
  'one-last-run': { width: 1080, height: 1350, name: 'One Last Run' },
  'still-building': { width: 1920, height: 1080, name: 'Still Building' }
} as const satisfies Record<PosterId, { width: number; height: number; name: string }>

export const fileName = (poster: PosterId) => `recap-${poster}.png`

/** Draws the poster at its exact download size. */
export async function renderPng(poster: PosterId, template: string, recap: Recap): Promise<Blob> {
  const { width, height } = POSTER[poster]
  const url = URL.createObjectURL(new Blob([await drawPoster(template, recap)], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const pen = canvas.getContext('2d')
    if (!pen) throw new Error('This browser could not draw the poster.')
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(image, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('This browser could not save the poster.')
    return blob
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Opens the share sheet on a phone that has one, and downloads everywhere else. Returns false if cancelled. */
export async function savePng(blob: Blob, poster: PosterId): Promise<boolean> {
  const file = new File([blob], fileName(poster), { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return true
}
