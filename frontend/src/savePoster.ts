import type { PosterId } from '@recap/core'

export const POSTER = {
  'one-last-run': { width: 1080, height: 1350, name: 'One Last Run' },
  'still-building': { width: 1920, height: 1080, name: 'Still Building' }
} as const satisfies Record<PosterId, { width: number; height: number; name: string }>

export const fileName = (poster: PosterId) => `recap-${poster}.png`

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
