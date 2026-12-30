import { loadBrowserAssets, wasmUrl } from '@recap/posters/browser'
import { renderPng } from '@recap/posters/png'
import type { ExportRequest, ExportResult } from './index.ts'

self.onmessage = async ({ data }: MessageEvent<ExportRequest>) => {
  try {
    const plates = await loadBrowserAssets()
    const bytes = await renderPng(data.recap, data.template, wasmUrl, plates)
    const png =
      bytes.buffer instanceof ArrayBuffer && bytes.byteLength === bytes.buffer.byteLength
        ? bytes.buffer
        : bytes.slice().buffer
    self.postMessage({ png } satisfies ExportResult, { transfer: [png] })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Poster export failed'
    self.postMessage({ error: message } satisfies ExportResult)
  }
}
