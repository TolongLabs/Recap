import type { Recap } from '@recap/core'
import type { Plates } from './index.mjs'
import { Board, esc, measure, n0, pct, hour } from './draw.mjs'
import { CREW } from './cockpit.ts'

type Github = NonNullable<Recap['github']>
type Align = { c?: 1; r?: 1 }

function github(r: Recap): Github {
  if (!r.github) throw new Error('Missing GitHub data')
  return r.github
}

const ratio = (n: number, total: number) => (total > 0 ? pct(n / total) : '-')
const projects = (g: Github) => g.publicRepos + (g.privateRepos ?? 0)
const toolCount = (n: number, total: number) => (total > 0 ? `${n}/${total}` : String(n))

const C = {
  ink: '#041573',
  cobalt: '#071aa2',
  en: '#fff9e5',
  sec: '#c5d9ff',
  or: '#ff6018',
  gr: '#a0eb9b',
  gr2: '#42c866',
  ye: '#ffcc33'
}
const LV = [
  null,
  ['#77cd82', '#a0eb9b', '#b3f2a4'],
  ['#33ab55', '#42c866', '#53da74'],
  ['#0c7541', '#13884a', '#1d9857'],
  ['#043624', '#01452f', '#0b573b']
] as const
const lvl = (v: number) => (v > 8 ? 4 : v > 5 ? 3 : v > 2 ? 2 : v > 0 ? 1 : 0)
const windows = (daily: number[], year: number) => {
  const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7
  return daily
    .map((v, i) => {
      const l = lvl(v),
        q = i + offset
      return l
        ? `<rect x="${17 + 19 * Math.floor(q / 7)}" y="${511 + 19 * (q % 7)}" width="17" height="17" fill="url(#w${l})" stroke="#2d3d35" stroke-opacity=".24" stroke-width=".6"/>`
        : ''
    })
    .join('')
}
const DEF = `<defs>${LV.map((g, i) => (g ? `<linearGradient id="w${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset=".3" stop-color="${g[1]}"/><stop offset="1" stop-color="${g[2]}"/></linearGradient>` : '')).join('')}<linearGradient id="flap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1f66"/><stop offset=".49" stop-color="#081247"/><stop offset=".51" stop-color="#040d33"/><stop offset="1" stop-color="#050f40"/></linearGradient><clipPath id="face"><circle cx="136" cy="114" r="61"/></clipPath></defs>`
const frame = (b: Board, r: Recap, P: Plates) => {
  const g = github(r)
  if (g.partial) b.text('From available logs', 392, 855, 22, 'bar5', 'en', { c: 1 })
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1920" height="1080" viewBox="0 0 1920 1080">${DEF}<image href="${esc(P.campus)}" width="1920" height="1080"/>${windows(g.daily, r.period.year)}<svg x="1064" y="99" width="784" height="879" viewBox="0 0 784 879">${b.body()}</svg></svg>`
}
type Part = [string, number, string, string?]
const parts = (g: Github) => {
  const rows: Part[] = [
    ['Commits', g.commits, 'en'],
    ['Pull Requests', g.pullRequests, 'sec', 'PRs'],
    ['Issues', g.issues, 'or'],
    ['Private Work', g.private, 'gr', 'Private']
  ]
  return rows.filter((q) => q[1] > 0)
}
const penta = (cx: number, cy: number) => {
  const round = (v: number) => Math.round(v * 10) / 10
  const pt = (r: number, i: number): [number, number] => {
    const angle = ((-90 + 72 * i) * Math.PI) / 180
    return [round(cx + r * Math.cos(angle)), round(cy + r * Math.sin(angle))]
  }
  return { pt, poly: (rs: number[]) => 'M' + rs.map((r, i) => pt(r, i).join(' ')).join('L') + 'Z' }
}
const shape = ({ shape: s }: Github) => {
  if (!s) throw new Error('Missing GitHub shape')
  return [s.merged, s.closed, s.active, s.cosigned, s.night] as const
}

export function facts(r: Recap, P: Plates): string {
  const b = new Board(C),
    g = github(r),
    l = 72,
    R = 712,
    o = { ls: -3 }
  b.rect(44, 26, 696, 828, 'en', { s: 'ink', sw: 5 })
  b.circle(136, 114, 64, '#152522', { s: 'ink', sw: 5 })
  if (r.person.avatar && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(r.person.avatar))
    b.add(
      `<image href="${esc(r.person.avatar)}" x="75" y="53" width="122" height="122" clip-path="url(#face)" preserveAspectRatio="xMidYMid slice"/>`
    )
  else b.sprite(CREW.claude.slice(0, 13), 136 - 48, 76, 6, { '#': '#d8ffdc', m: '#65877a', d: '#314d47', k: '#0c1815' })
  const name = r.person.name,
    el = /^[aeiouhàâéèêëîïôûü]/i.test(name) ? 'd’' : 'de ',
    line = el + name,
    z = Math.min(72, (60 * (R - 224)) / Math.max(1, measure(line, 60, 'g9', -4)))
  b.text('Faits', 224, 114 - 70, 72, 'g9', 'ink', { ls: -4 })
  b.text(line, 224, 114, z, 'g9', 'ink', { ls: -4 })
  b.text(`GitHub ${r.period.year}`, R, 66, 34, 'g7', 'ink', { ...o, r: 1 })
  const bar = (y: number, h: number, x = l, w = R - l) => b.rect(x, y, w, h, 'ink')
  bar(198, 14)
  b.text('Contributions', l, 248, 50, 'g9', 'ink', o)
  b.text(n0(g.total), R, 224, 88, 'g9', 'or', { r: 1, ls: -5, fit: 290 })
  bar(324, 8)
  let y = 332
  const rows = parts(g)
  for (let i = 0; i < 4; i++) {
    const q = rows[i]
    if (q) {
      const n = b.text(q[0], l, y + 6, 36, 'g7', 'ink', o)
      b.text(n0(q[1]), n.end + 12, y + 6, 36, 'g5', 'ink', { ...o, fit: 584 - n.end })
      b.text(ratio(q[1], g.total), R, y + 6, 36, 'g7', 'ink', { ...o, r: 1, fit: 108 })
    }
    y += 47
    if (i < 3) bar(y, 2)
  }
  bar(y, 12)
  y += 26
  const col = (x: number, h: string, xs: [string, string][]) => {
    b.text(h, x, y, 34, 'g9', 'ink', o)
    xs.forEach(([a, v], i) => {
      b.text(a, x, y + 48 + i * 42, 35, 'g5', 'ink', { ...o, fit: 193 })
      b.text(v, x + 300, y + 48 + i * 42, 35, 'g7', 'ink', { ...o, r: 1, fit: 100 })
    })
  }
  const tot = projects(g)
  col(
    72,
    '% of Commits',
    g.languages.slice(0, 3).map((q) => [q.name, pct(q.share)])
  )
  col(
    412,
    '% of Projects',
    g.tools.slice(0, 3).map((q) => [q.name, ratio(q.n, tot)])
  )
  bar(y + 4, 164, 391, 2)
  bar(y + 40, 2, 72, 300)
  bar(y + 40, 2, 412, 300)
  y += 180
  bar(y, 3)
  const m = b.text('Made In:', l, y + 10, 35, 'g9', 'ink', o)
  const repos =
    g.privateRepos === null
      ? `${g.publicRepos} public repos`
      : `${g.publicRepos} public, ${g.privateRepos} private repos`
  b.text(repos, m.end + 9, y + 10, 35, 'g5', 'ink', { ...o, fit: R - m.end - 9 })
  bar(y + 53, 3)
  b.text('Not a significant source of sleep.', l, y + 65, 37, 'g9', 'ink', o)
  return frame(b, r, P)
}
export function blueprint(r: Recap, P: Plates): string {
  const b = new Board(C),
    g = github(r),
    tot = projects(g)
  let f = '',
    h = ''
  for (let x = 0; x <= 784; x += 28) {
    if (x % 140) f += `M${x} 0V879`
    else h += `M${x} 0V879`
  }
  for (let y = 11; y <= 879; y += 28) {
    if ((y - 11) % 140) f += `M0 ${y}H784`
    else h += `M0 ${y}H784`
  }
  b.line(f, 'en', 1, { o: 0.09 })
  b.line(h, 'en', 1.5, { o: 0.17 })
  b.text(`GitHub ${r.period.year}`, 40, 34, 60, 'g6', 'en', { ls: -4 })
  const dates = r.period.label.endsWith(` ${r.period.year}`) ? r.period.label.slice(0, -5) : r.period.label
  b.text(dates, 742, 48, 36, 'plex', 'sec', { r: 1, ls: -5, fit: 346 })
  b.line('M42 104H742', 'en', 3)
  b.text(n0(g.total), 34, 108, 152, 'g6', 'en', { ls: -5, fit: 490 })
  b.text('Contributions', 44, 256, 42, 'bar5', 'sec')
  const ps = parts(g)
  const column = 700 / Math.max(1, ps.length)
  let x = 42
  ps.forEach(([, v, c]) => {
    if (!g.total) return
    const w = (700 * v) / g.total
    b.rect(x, 306, Math.max(2, w - 4), 22, c)
    x += w
  })
  ps.forEach(([n, v, c, sh], i) => {
    const q = 42 + i * column
    b.rect(q, 346, 16, 16, c)
    b.text(n0(v), q + 26, 334, 40, 'g6', 'en', { ls: -4, fit: column - 36 })
    b.text(sh || n, q, 376, 34, 'bar5', 'sec')
  })
  let la = 'M684 304V150M702 304V150'
  for (let y = 304; y > 166; y -= 17) la += `M684 ${y}L702 ${y - 17}`
  b.line(la, 'en', 2.5)
  let ji = 'M540 150H742M550 138H742M540 150L550 138'
  for (let q = 550; q < 740; q += 16) ji += `M${q} 138L${q + 8} 150L${Math.min(q + 16, 742)} 138`
  b.line(ji, 'or', 2.5)
  b.line('M693 118L552 138M693 118L740 138M693 118L684 138M693 118L702 138', 'or', 2)
  b.rect(720, 150, 22, 22, 'or')
  b.line('M590 150V180M562 196L590 180L618 196', 'en', 2)
  b.rect(551, 196, 78, 36, 'cobalt', { s: 'en', sw: 2.5 })
  b.text(r.period.year + 1, 590, 200, 28, 'plex', 'en', { c: 1, ls: -4 })
  const cx = 240,
    cy = 594,
    R = 108,
    { pt, poly } = penta(cx, cy)
  for (const q of [0.25, 0.5, 0.75]) b.line(poly(Array<number>(5).fill(R * q)), 'sec', 1.5, { o: 0.5 })
  b.line(poly(Array<number>(5).fill(R)), 'en', 5)
  b.line([0, 1, 2, 3, 4].map((i) => `M${cx} ${cy}L${pt(R, i).join(' ')}`).join(''), 'sec', 1.5, { o: 0.5 })
  const s = shape(g)
  b.line(poly(s.map((v) => v * R)), 'or', 4, { fill: 'or', fo: 0.45 })
  b.text(`${pct(s[0])} Merged`, cx, 438, 36, 'bar5', 'en', { c: 1 })
  const lb = (v: number, t: string, x: number, y: number, o: Align) => {
    b.text(pct(v), x, y, 38, 'g6', 'en', { ...o, ls: -3 })
    b.text(t, x, y + 36, 34, 'bar5', 'sec', o)
  }
  lb(s[1], 'Closed', 358, 534, {})
  lb(s[2], 'Active', cx + 84, 692, { c: 1 })
  lb(s[3], 'With AI', cx - 84, 692, { c: 1 })
  lb(s[4], 'Night', 124, 534, { r: 1 })
  b.text('Materials', 476, 428, 42, 'g6', 'en', { ls: -3 })
  b.line('M476 476H742', 'en', 2.5)
  const L = g.languages.slice(0, 3),
    T = g.tools.slice(0, 7 - L.length)
  const materials: [string, string, string][] = [
    ...L.map((q): [string, string, string] => [q.name, pct(q.share), 'or']),
    ...T.map((q): [string, string, string] => [q.name, toolCount(q.n, tot), 'sec'])
  ]
  materials.forEach(([a, v, c], i) => {
    const y = 484 + i * 39
    const valueWidth = Math.min(155, measure(v, 36, 'bar5'))
    b.text(a, 476, y, 36, 'bar5', 'en', { fit: Math.min(180, 258 - valueWidth) })
    b.text(v, 742, y, 36, 'bar5', c, { r: 1, fit: 155 })
    if (i === L.length - 1) b.line(`M476 ${y + 38}H742`, 'sec', 1.5, { o: 0.6 })
  })
  b.rect(42, 770, 700, 84, 'cobalt', { s: 'en', sw: 3 })
  b.line('M42 812H584M270 770V854M584 770V854', 'en', 2)
  const m = { ls: -6 }
  b.text('Drawn By', 56, 773, 34, 'plex', 'sec', m)
  b.text('Me', 284, 773, 34, 'plex', 'en', m)
  b.text('Approved By', 56, 814, 34, 'plex', 'sec', m)
  if (g.selfMerged === null) throw new Error('Missing self-merge share')
  b.text(`Also Me (${pct(g.selfMerged)})`, 284, 814, 34, 'plex', 'en', m)
  b.text(tot, 663, 771, 44, 'g6', 'en', { c: 1, ls: -3, fit: 146 })
  b.text('Projects', 663, 813, 34, 'bar5', 'sec', { c: 1 })
  return frame(b, r, P)
}
const PLANE =
  'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z'
export function flip(r: Recap, P: Plates): string {
  const b = new Board(C),
    g = github(r),
    tot = projects(g)
  b.add(`<g transform="translate(38 26) scale(2.667)"><path fill="${C.or}" d="${PLANE}"/></g>`)
  b.text('Contributions', 112, 28, 60, 'g6', 'en', { ls: -4 })
  b.text(`GitHub ${r.period.year}`, 742, 42, 42, 'bar5', 'sec', { r: 1 })
  const row = (s: string, n: number, x: number, y: number, w: number, h: number, z: number, k: string, rx = 4) => {
    // Use one wide flap when the value would otherwise lose characters.
    const chars = [...s]
    const wide = chars.length > n
    const cells = wide ? 1 : n
    const width = wide ? w * n : w
    for (let i = 0; i < cells; i++) {
      const c = wide ? s : (chars[i] ?? ' ')
      b.rect(x + i * width, y, width - 3, h, 'url(#flap)', { rx })
      if (c !== ' ') b.text(c, x + i * width + (width - 3) / 2, y + (h - z) / 2, z, 'bar6', k, { c: 1, fit: width - 6 })
      b.rect(x + i * width, y + h / 2 - 1, width - 3, h > 100 ? 3 : 2, 'ink')
    }
  }
  row(n0(g.total).padStart(6), 6, 42, 108, 117, 166, 158, 'or', 8)
  const mm = g.medianMergeMinutes
  if (mm === null || g.peakHour === null) throw new Error('Missing Flip Board timing')
  const fast = mm < 60 ? `${mm} MIN` : mm < 1440 ? `${Math.round(mm / 60)} HRS` : 'BOARDED',
    L = g.languages.slice(0, 3),
    T = g.tools[0]
  type Flight = [string, string, string, string]
  const flights: Flight[] = [
    ['COMMITS', n0(g.commits), 'HOURLY', 'en'],
    ['PULL REQS', n0(g.pullRequests), fast, 'en'],
    ['ISSUES', n0(g.issues), 'ON TIME', 'en'],
    ...L.map((q, i): Flight => [
      q.name.toUpperCase(),
      pct(q.share),
      ['NONSTOP', 'ON TIME', 'LANDED'][i] ?? 'ON TIME',
      i ? 'en' : 'or'
    ])
  ]
  if (T) flights.push([T.name.toUpperCase(), toolCount(T.n, tot), 'ON TIME', 'en'])
  flights.push(['SLEEP', hour(g.peakHour).replace(' ', ''), 'DELAYED', 'gr'])
  flights.forEach(([a, v, c, k], i) => {
    const y = 296 + i * 60
    row(a, 10, 42, y, 30, 53, 41, 'en')
    row(String(v).padStart(5), 5, 363, y, 30, 53, 41, 'sec')
    row(c, 7, 534, y, 30, 53, 41, k)
  })
  b.rect(42, 786, 700, 3, 'en')
  b.text('Languages by Commits, Tools by Projects', 42, 802, 38, 'bar5', 'sec')
  return frame(b, r, P)
}
export function stack(r: Recap, P: Plates): string {
  const b = new Board(C),
    g = github(r),
    tot = projects(g)
  b.text(`My Stack ${r.period.year}`, 40, 32, 60, 'g6', 'en', { ls: -4 })
  b.text(`${tot} Projects`, 742, 46, 42, 'bar5', 'sec', { r: 1, fit: 278 })
  const ln = (d: string, k: string) => b.line(d, k, 17, { cap: 'round' })
  ln('M392 142V690', 'sec')
  ln('M66 170H146L638 662H726', 'gr2')
  ln('M66 662H146L638 170H726', 'ye')
  ln('M60 416H726', 'or')
  // Station center, label direction and available label width.
  const slots = {
      interface: [
        [104, 416, 'a', 188],
        [228, 416, 'b', 188],
        [546, 416, 'a', 188],
        [676, 416, 'b', 188]
      ],
      python: [
        [100, 170, 'b', 182],
        [254, 278, 'l', 182],
        [530, 554, 'r', 182],
        [690, 662, 'b', 138]
      ],
      quality: [
        [100, 662, 'b', 182],
        [254, 554, 'l', 182],
        [530, 278, 'r', 182],
        [690, 170, 'b', 182]
      ],
      platform: [
        [392, 150, 'r', 192],
        [392, 206, 'r', 192],
        [392, 612, 'r', 192],
        [392, 684, 'r', 174]
      ]
    } as const,
    max = Math.max(1, ...g.tools.map((t) => t.n))
  for (const [line, ss] of Object.entries(slots))
    g.tools
      .filter((t) => t.line === line)
      .slice(0, 4)
      .forEach((t, i) => {
        const slot = ss[i]
        if (!slot) return
        const [x, y, s, limit] = slot,
          q = 9 + 12 * Math.sqrt(t.n / max)
        b.circle(x, y, q, 'en', { s: 'ink', sw: 6 })
        const countWidth = Math.min(88, measure(String(t.n), 36, 'bar6'))
        const nw = Math.min(limit - countWidth - 8, measure(t.name, 36, 'bar6')),
          w = nw + 8 + countWidth
        let lx = s === 'l' ? x - q - 8 - w : s === 'r' ? x + q + 8 : x - w / 2
        lx = Math.max(42, Math.min(742 - w, lx))
        const ly = s === 'a' ? y - q - 40 : s === 'b' ? (y < 200 ? y - q - 42 : y + q + 4) : y - 18
        b.text(t.name, lx, ly, 36, 'bar6', 'en', { fit: nw })
        b.text(t.n, lx + nw + 8, ly, 36, 'bar6', 'sec', { fit: 88 })
      })
  b.circle(392, 416, 58, 'en', { s: 'ink', sw: 10 })
  b.text('main', 392, 395, 38, 'g6', 'ink', { c: 1, ls: -4 })
  const legend: [string, string, number][] = [
    ['Interface', 'or', 42],
    ['Python', 'gr2', 236],
    ['Quality', 'ye', 398],
    ['Platform', 'sec', 562]
  ]
  legend.forEach(([n, k, x]) => {
    b.rect(x, 742, 34, 14, k, { rx: 7 })
    b.text(n, x + 44, 730, 36, 'bar5', 'en')
  })
  b.rect(42, 776, 700, 3, 'en')
  const a = b.text(n0(g.total), 38, 788, 62, 'g6', 'or', { ls: -5, fit: 170 })
  b.text('Contributions', a.end + 12, 804, 37, 'bar5', 'en')
  const L = g.languages[0]
  if (L) {
    const q = b.text(L.name, 742, 804, 37, 'bar5', 'en', { r: 1, fit: 164 })
    b.text(pct(L.share), q.x - 10, 788, 62, 'g6', 'or', { r: 1, ls: -5, fit: 136 })
  }
  return frame(b, r, P)
}
export function pentagon(r: Recap, P: Plates): string {
  const b = new Board(C),
    g = github(r)
  b.text(n0(g.total), 34, 18, 138, 'g6', 'en', { ls: -5, fit: 430 })
  b.text('Contributions', 742, 46, 46, 'bar5', 'en', { r: 1 })
  b.text(`GitHub ${r.period.year}`, 742, 96, 42, 'bar5', 'sec', { r: 1 })
  const cx = 392,
    cy = 442,
    R = 206,
    { pt, poly } = penta(cx, cy),
    s = shape(g)
  b.line(poly(Array<number>(5).fill(R)), null, 0, { fill: 'ink', o: 0.55 })
  for (const q of [0.2, 0.4, 0.6, 0.8]) b.line(poly(Array<number>(5).fill(R * q)), 'sec', 2, { o: 0.45 })
  b.line(poly(Array<number>(5).fill(R)), 'en', 5)
  b.line([0, 1, 2, 3, 4].map((i) => `M${cx} ${cy}L${pt(R, i).join(' ')}`).join(''), 'sec', 2, { o: 0.45 })
  b.line(poly(s.map((v) => v * R)), 'or', 7, { fill: 'or', fo: 0.6 })
  s.forEach((v, i) => b.circle(...pt(v * R, i), 12, 'en', { s: 'or', sw: 6 }))
  const lab = (v: number, t: string, x: number, y: number, o: Align) => {
    b.text(pct(v), x, y, 66, 'g6', 'en', { ...o, ls: -4 })
    b.text(t, x, y + 62, 37, 'bar5', 'sec', o)
  }
  b.text(pct(s[0]), cx - 8, 160, 66, 'g6', 'en', { r: 1, ls: -4 })
  b.text('PRs Merged', cx + 8, 184, 37, 'bar5', 'sec')
  lab(s[1], 'Issues Closed', 742, 222, { r: 1 })
  lab(s[2], 'Days Active', 742, 566, { r: 1 })
  lab(s[3], 'AI Co-Signed', 42, 566, {})
  lab(s[4], 'Night Commits', 42, 222, {})
  let x = 42
  const L = g.languages.slice(0, 3),
    rest = 1 - L.reduce((a, q) => a + q.share, 0)
  const color = (i: number) => ['or', 'en', 'sec'][i] ?? 'ink'
  const segments: [number, string][] = L.map((q, i) => [q.share, color(i)])
  segments.push([rest, 'ink'])
  segments.forEach(([v, k]) => {
    const w = 700 * v
    if (w > 5) b.rect(x, 698, w - 4, 26, k)
    x += w
  })
  const labels = L.map((q) => `${q.name} ${pct(q.share)}`)
  const widths = labels.map((label) => measure(label, 36, 'bar5'))
  const room = 700 - 52 * L.length + 28
  const fit = widths.reduce((sum, w) => sum + w, 0) > room ? room / Math.max(1, L.length) : room
  let lx = 42
  labels.forEach((label, i) => {
    b.rect(lx, 746, 16, 16, color(i))
    const t = b.text(label, lx + 24, 734, 36, 'bar5', 'en', { fit })
    lx = t.end + 28
  })
  b.rect(42, 784, 700, 3, 'en')
  b.text(
    g.tools
      .slice(0, 5)
      .map((t) => t.name)
      .join(', '),
    42,
    802,
    40,
    'bar5',
    'en',
    { fit: 700 }
  )
  return frame(b, r, P)
}
