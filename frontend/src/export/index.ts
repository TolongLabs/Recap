import { TEMPLATES, type Recap } from '@recap/core'

export type ExportRequest = { recap: Recap; template: string }
export type ExportResult = { png: ArrayBuffer } | { error: string }

export async function exportPoster(recap: Recap, template: string): Promise<File> {
  const entry = TEMPLATES.find(({ id }) => id === template)
  if (!entry) throw new Error('Unknown template')

  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  try {
    const png = await new Promise<ArrayBuffer>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<ExportResult>) => {
        if ('error' in data) reject(new Error(data.error))
        else resolve(data.png)
      }
      worker.onerror = (event) => reject(new Error(event.message || 'Poster export failed'))
      worker.onmessageerror = () => reject(new Error('Could not read poster export'))
      worker.postMessage({ recap, template } satisfies ExportRequest)
    })
    return new File([png], `recap-${entry.poster}.png`, { type: 'image/png' })
  } finally {
    worker.terminate()
  }
}
