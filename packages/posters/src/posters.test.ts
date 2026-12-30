import { TEMPLATES } from '@recap/core'
import { sample } from '@recap/core/sample'
import { beforeAll, describe, expect, it } from 'vitest'
import { POSTERS } from './index.mjs'
import { loadFonts } from './node.mjs'

const plates = { cockpit: 'plate', glass: 'plate', campus: 'plate' }

describe('posters', () => {
  beforeAll(() => loadFonts())

  it('has one drawing for every template', () => {
    expect(Object.keys(POSTERS).sort()).toEqual(TEMPLATES.map((template) => template.id).sort())
  })

  it.each(Object.entries(POSTERS))('%s draws the sample with no broken value', (_id, draw) => {
    const svg = draw(sample, plates)
    expect(svg).toMatch(/^<svg /)
    expect(svg).not.toMatch(/NaN|undefined|Infinity|\[object/)
  })
})
