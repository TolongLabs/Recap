// Small SVG drawing kit. Text becomes paths, so no surface needs the fonts installed.
import opentype from 'opentype.js'
export const FONT_FILES = {
  b612: 'b612-mono-400',
  b612b: 'b612-mono-700',
  vt: 'vt323-400',
  p2: 'press-start-2p-400',
  share: 'share-tech-mono-400',
  jersey: 'jersey-10-400',
  g5: 'geist-sans-500',
  g6: 'geist-sans-600',
  g7: 'geist-sans-700',
  g9: 'geist-sans-900',
  bar5: 'barlow-semi-condensed-500',
  bar6: 'barlow-semi-condensed-600',
  plex: 'ibm-plex-mono-500'
}
// Nothing here touches the disk, so the site, the command and the tests share one kit. Load every font first.
export const fonts = {}
export const setFont = (key, buffer) => {
  fonts[key] = opentype.parse(buffer)
}
const f1 = (n) => Math.round(n * 10) / 10
export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// Choose the same face for measuring and drawing. Try the bundled fonts
// before replacing an unsupported character with a visible question mark.
function face(text, font) {
  const covers = (f) => [...text].every((c) => f.charToGlyphIndex(c) !== 0)
  const preferred = fonts[font]
  if (covers(preferred)) return [text, preferred]
  const alternate = Object.values(fonts).find(covers)
  if (alternate) return [text, alternate]
  return [[...text].map((c) => (preferred.charToGlyphIndex(c) ? c : '?')).join(''), preferred]
}
const NOLIG = { liga: false, rlig: false }
export function measure(s, size, font, ls = 0) {
  const [text, F] = face(String(s), font)
  return F.getAdvanceWidth(text, size, { kerning: true, features: NOLIG }) + (ls / 100) * size * [...text].length
}
export class Board {
  constructor(colors) {
    this.c = colors
    this.out = { base: [], glowA: [], glowB: [] }
  }
  col(k) {
    return this.c[k] || k
  }
  add(x, g) {
    this.out[g || 'base'].push(x)
  }
  // x is the left edge, the right edge (r) or the centre (c); y is the top of a line box as tall as the type size.
  text(s, x, y, size, font, k, o = {}) {
    const [text, F] = face(String(s), font)
    let ls = o.ls || 0,
      w = measure(s, size, font, ls)
    if (o.fit && w > o.fit) {
      const q = o.fit / w
      if (!o.keepTop) y += (size * (1 - q)) / 2
      size *= q
      w = o.fit
    }
    const a = F.tables.hhea.ascender / F.unitsPerEm,
      d = -F.tables.hhea.descender / F.unitsPerEm,
      base = y + size / 2 + ((a - d) / 2) * size
    const x0 = o.r ? x - w : o.c ? x - w / 2 : x
    let p = '',
      cx = x0
    const gl = F.stringToGlyphs(text, { features: NOLIG })
    gl.forEach((g, i) => {
      p += g.getPath(cx, base, size).toPathData(1)
      cx +=
        (g.advanceWidth / F.unitsPerEm) * size +
        (gl[i + 1] ? (F.getKerningValue(g, gl[i + 1]) / F.unitsPerEm) * size : 0) +
        (ls / 100) * size
    })
    this.add(`<path d="${p}" fill="${this.col(k)}"${o.o ? ` opacity="${o.o}"` : ''}/>`, o.g)
    return { x: x0, w, end: x0 + w, size }
  }
  rect(x, y, w, h, k, o = {}) {
    this.add(
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"${o.rx ? ` rx="${o.rx}"` : ''} fill="${k ? this.col(k) : 'none'}"${o.s ? ` stroke="${this.col(o.s)}" stroke-width="${o.sw}"` : ''}${o.o !== undefined ? ` opacity="${f1(o.o * 100) / 100}"` : ''}/>`,
      o.g
    )
  }
  line(d, k, w, o = {}) {
    this.add(
      `<path d="${d}" fill="${o.fill ? this.col(o.fill) : 'none'}"${o.fo ? ` fill-opacity="${o.fo}"` : ''} stroke="${k ? this.col(k) : 'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="${o.cap || 'butt'}"${o.o !== undefined ? ` opacity="${o.o}"` : ''}/>`,
      o.g
    )
  }
  circle(x, y, r, k, o = {}) {
    this.add(
      `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${k ? this.col(k) : 'none'}"${o.s ? ` stroke="${this.col(o.s)}" stroke-width="${o.sw}"` : ''}${o.o !== undefined ? ` opacity="${o.o}"` : ''}/>`,
      o.g
    )
  }
  sprite(rows, x, y, s, map, o = {}) {
    const by = {}
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const k = map[r[i]]
        if (!k) continue
        let e = i
        while (r[e + 1] === r[i]) e++
        ;(by[k] ||= []).push(
          `M${f1(x + i * s)} ${f1(y + j * s)}H${f1(x + (e + 1) * s)}V${f1(y + (j + 1) * s)}H${f1(x + i * s)}Z`
        )
        i = e
      }
    })
    for (const [k, d] of Object.entries(by)) this.add(`<path d="${d.join('')}" fill="${this.col(k)}"/>`, o.g)
  }
  body() {
    const g = (id, xs) => (xs.length ? `<g filter="url(#${id})">${xs.join('')}</g>` : '')
    return this.out.base.join('') + g('glowA', this.out.glowA) + g('glowB', this.out.glowB)
  }
}
const glow = (id, c) =>
  `<filter id="${id}" x="-60" y="-60" width="1900" height="1100" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="a"/><feGaussianBlur in="SourceAlpha" stdDeviation="15" result="b"/><feFlood flood-color="${c}" flood-opacity=".45"/><feComposite in2="a" operator="in" result="a1"/><feFlood flood-color="${c}" flood-opacity=".28"/><feComposite in2="b" operator="in" result="b1"/><feMerge><feMergeNode in="b1"/><feMergeNode in="a1"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
export const DEFS = `<defs>${glow('glowA', '#99ffc7')}${glow('glowB', '#ff874f')}</defs>`
export const n0 = (v) => Math.round(v).toLocaleString('en-US')
export const big = (v) => (v >= 1e9 ? [v / 1e9, 'B'] : v >= 1e6 ? [v / 1e6, 'M'] : v >= 1e3 ? [v / 1e3, 'K'] : [v, ''])
export const short = (v, d = 1) => {
  const [q, u] = big(v)
  return (q >= 100 || !u ? Math.round(q) : q.toFixed(d).replace(/\.0$/, '')) + u
}
export const pct = (v) => Math.round(v * 100) + '%'
export const hour = (h) => (h === 0 ? '12 AM' : h < 12 ? h + ' AM' : h === 12 ? '12 PM' : h - 12 + ' PM')
export const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
export const LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export const dayLabel = (i) => {
  let m = 0
  while (i >= LEN[m]) i -= LEN[m++]
  return `${i + 1} ${MON[m]}`
}
