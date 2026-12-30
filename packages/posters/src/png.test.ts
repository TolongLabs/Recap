import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { sample } from '@recap/core/sample'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadFonts, loadPlates } from './node.mjs'
import { renderPng } from './png.ts'

const recap = { ...sample, sample: false }
const plates = loadPlates()
const wasm = readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm'))

describe('renderPng', () => {
  beforeAll(() => loadFonts(), 30000)

  it('rejects unknown templates including inherited keys', async () => {
    await expect(renderPng(recap, 'constructor', wasm, plates)).rejects.toThrow(/unknown template/i)
  })

  it('rejects locked templates', async () => {
    await expect(renderPng({ ...recap, github: null }, 'facts-label', wasm, plates)).rejects.toThrow(/locked/i)
  })

  it('rejects sample data', async () => {
    await expect(renderPng(sample, 'pilot-status', wasm, plates)).rejects.toThrow(/sample/i)
  })

  it('rejects image attribute injection', async () => {
    const person = { ...recap.person, avatar: 'data:image/png;base64,AA==" x="0' }
    await expect(renderPng({ ...recap, person }, 'facts-label', wasm, plates)).rejects.toThrow(/local image/i)
  })

  it.each([
    { template: 'pilot-status', width: 1080, height: 1350 },
    { template: 'facts-label', width: 1920, height: 1080 }
  ])(
    'renders $template at $width x $height',
    async ({ template, width, height }) => {
      const png = await renderPng(recap, template, wasm, plates)
      expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
      const header = new DataView(png.buffer, png.byteOffset, png.byteLength)
      expect(header.getUint32(16)).toBe(width)
      expect(header.getUint32(20)).toBe(height)
    },
    60000
  )
})
