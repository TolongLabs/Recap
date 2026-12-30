import { Board, DEFS, LEN, MON, big, dayLabel, hour, n0, pct, short } from './draw.mjs'
const C = {
  phos: '#d8ffdc',
  amb: '#ff854a',
  idle: '#7d9f91',
  sec: '#b1d3be',
  track: '#314d47',
  glass: '#152522',
  dark: '#0c1815',
  mid: '#65877a'
}
const sum = (a) => a.reduce((x, y) => x + y, 0)
export const CREW = {
  claude: [
    '......mmmm......',
    '...mmmmmmmmmm...',
    '...mmmm##mmmm...',
    '..############..',
    '.dddddddddddddd.',
    '...##########...',
    '..############..',
    '..##kk####kk##..',
    '..##kk####kk##..',
    '..############..',
    '..###kkkkkk###..',
    '...##########...',
    '.....mmmmmm.....',
    '..mmmmm##mmmmm..',
    '.mmmmmm##mmmmmm.',
    '.##mmmm##mmmm##.',
    '...mmmm..mmmm...',
    '...ddd....ddd...'
  ],
  gpt: [
    '.......##.......',
    '.......dd.......',
    '...mmmmmmmmmm...',
    '..mm########mm..',
    '.mm##########mm.',
    '.mm##########mm.',
    '####kkkkkkkk####',
    '####k##kk##k####',
    '####kkkkkkkk####',
    '.mm##########mm.',
    '..m####kk####m..',
    '...##########...',
    '....dddddddd....',
    '..####mmmm####..',
    '..#mm######mm#..',
    '..##mm####mm##..',
    '....##....##....',
    '...ddd....ddd...'
  ],
  gemini: [
    '.mmmmmm..mmmmmm.',
    '.......##.......',
    '.......##.......',
    '....########....',
    '..############..',
    '.##############.',
    '.###kk####kk###.',
    '.###kk####kk###.',
    '.##############.',
    '.####k####k####.',
    '..####kkkk####..',
    '...##########...',
    '..mm.mmmmmm.mm..',
    '.mm..m####m..mm.',
    '.m...m####m...m.',
    '.....mmmmmm.....',
    '......#..#......',
    '.....dd..dd.....'
  ],
  other: [
    '................',
    '..##........##..',
    '..mm........mm..',
    '..############..',
    '.##############.',
    '.##mmmmmmmmmm##.',
    '.##mkkkmmkkkm##.',
    '.##mk#kmmk#km##.',
    '.##mkkkmmkkkm##.',
    '.##mmmmmmmmmm##.',
    '.###k#k##k#k###.',
    '..############..',
    '......dddd......',
    '...##########...',
    '.mm#mmmmmmmm#mm.',
    '.mm#m######m#mm.',
    '...##########...',
    '..dddd....dddd..'
  ]
}
export const crewMap = { '#': 'phos', m: 'mid', d: 'track', k: 'dark' }
const frame = (b, r, plates) => {
  const [q, u] = big(r.agents.tokens),
    m = new Board(C) // mini PC
  m.text((q >= 100 ? Math.round(q) : q.toFixed(1)) + u, 176, 16, 212, 'jersey', 'phos', { c: 1, fit: 334, g: 'glowA' })
  m.text('Agent Tokens', 176, 182, 74, 'jersey', 'phos', { c: 1, fit: 340 })
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1920" height="2400" viewBox="0 0 1920 2400">${DEFS}<image href="${plates.cockpit}" width="1920" height="2400"/><g transform="translate(1278 468)" opacity=".95">${m.body()}</g><svg x="72" y="1272" width="1776" height="914" viewBox="0 0 1776 914">${b.body()}<image href="${plates.glass}" width="1776" height="914"/></svg></svg>`
}
export function pilot(r, P) {
  const b = new Board(C),
    h = r.habits,
    a = r.agents
  let x = 104
  const tabs = ['STAT', 'CREW', 'LOG', 'MAP', 'RADIO'].map((t, i) => {
    const n = b.text(t, x, 32, 62, 'share', i ? 'idle' : 'phos', { g: i ? undefined : 'glowA' })
    x += n.w + 84
    return n
  })
  const l = tabs[0].x - 22,
    e = tabs[0].end + 22
  b.line(`M60 118V102H${l}V60H${l + 12}M${e - 12} 60H${e}V102H1716V118`, 'phos', 4)
  b.text(r.period.label, 1716, 40, 48, 'share', 'sec', { r: 1 })
  a.byModel.slice(0, 3).forEach((m, i) => {
    const cx = 186 + i * 252
    b.sprite(CREW[m.family] || CREW.other, cx - 112, 146, 14, crewMap, { g: 'glowA' })
    b.text(m.name, cx, 410, 46, 'share', 'phos', { c: 1, fit: 238 })
    b.text(short(m.tokens), cx, 448, 104, 'jersey', 'phos', { c: 1, g: 'glowA', fit: 230 })
    b.text(`No. ${i + 1}`, cx, 548, 42, 'share', 'sec', { c: 1 })
  })
  const ag = a.byAgent,
    rest = ag.slice(2),
    rows = [
      ['MAIN', ag[0]?.name, ag[0]?.tokens],
      ['SIDE', ag[1]?.name, ag[1]?.tokens],
      ['PACK', rest.length === 1 ? rest[0].name : `${rest.length} Others`, sum(rest.map((q) => q.tokens))]
    ].filter((q) => q[2])
  rows.forEach(([s, n, v], i) => {
    const y = 616 + i * 56
    b.text(s, 60, y, 46, 'share', 'idle')
    b.text(n, 190, y, 46, 'share', 'phos', { fit: 282 })
    b.rect(486, y + 13, 190, 20, 'track')
    b.rect(486, y + 13, Math.max(4, (190 * v) / rows[0][2]), 20, 'phos')
    b.text(short(v), 816, y, 46, 'share', 'phos', { r: 1 })
  })
  ;[
    ['Persistence', 'Day Streak', h.streakDays],
    ['Restlessness', 'All-Nighters', h.allNighters],
    ['Overthinking', '“Ultrathink” Prompts', h.ultrathink],
    ['Manners', 'Prompts With “Please”', h.please],
    ['Paranoia', '/usage Checks', h.usageChecks],
    ['Trust', 'Subagents Spawned', a.subagents]
  ].forEach(([n, d, v], i) => {
    const y = 126 + i * 108,
      s = n === 'Paranoia'
    if (s) b.rect(868, y - 4, 848, 106, 'phos')
    b.text(n[0], 888, y - 18, 136, 'jersey', s ? 'glass' : 'phos', { g: s ? undefined : 'glowA' })
    b.text(n, 978, y + 3, 52, 'share', s ? 'glass' : 'phos')
    b.text(d, 978, y + 53, 42, 'share', s ? 'glass' : 'sec')
    b.text(n0(v), 1696, y - 8, 118, 'jersey', s ? 'glass' : 'phos', { r: 1, g: s ? undefined : 'glowA' })
  })
  b.rect(60, 788, 756, 88, 'phos', { o: 0.16 })
  b.text('Est. API Cost', 84, 808, 50, 'share', 'phos')
  b.text('$' + short(a.costUsd), 796, 776, 112, 'jersey', 'phos', { r: 1, g: 'glowA' })
  const H = Array.from({ length: 24 }, (_, i) => sum(h.hourByMonth.map((m) => m[i]))),
    mx = Math.max(...H),
    pk = H.indexOf(mx)
  b.rect(868, 788, 848, 88, 'phos', { o: 0.16 })
  b.text(`Peak ${hour(pk)}`, 892, 810, 46, 'share', 'phos')
  H.forEach((v, i) => {
    const q = (v / mx) * 66
    b.rect(1196 + i * 21, 866 - q, 15, q, 'phos', { o: i === pk ? 1 : 0.5 })
  })
  return frame(b, r, P)
}
const pol = (cx, cy, r, a) =>
  [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)].map((v) => Math.round(v * 10) / 10)
const wedge = (cx, cy, r1, r2, a, z) =>
  `M${pol(cx, cy, r2, a).join(' ')}A${r2} ${r2} 0 0 1 ${pol(cx, cy, r2, z).join(' ')}L${pol(cx, cy, r1, z).join(' ')}A${r1} ${r1} 0 0 0 ${pol(cx, cy, r1, a).join(' ')}Z`
export function radar(r, P) {
  const b = new Board(C),
    HM = r.habits.hourByMonth,
    cx = 600,
    cy = 457,
    night = new Set([22, 23, 0, 1, 2, 3]),
    mx = Math.max(...HM.flat()),
    tot = sum(HM.flat()),
    H = Array.from({ length: 24 }, (_, i) => sum(HM.map((m) => m[i])))
  b.circle(cx, cy, 384, '#0a1a17', { s: 'idle', sw: 4 })
  HM.forEach((row, m) =>
    row.forEach((v, h) => {
      const r2 = 120 + (m + 1) * 21,
        a = -90 + h * 15
      b.line(wedge(cx, cy, r2 - 19, r2 - 1, a + 0.7, a + 14.3), null, 0, {
        fill: v ? (night.has(h) ? 'amb' : 'phos') : 'track',
        o: v ? Math.round((0.1 + (0.9 * v) / mx) * 100) / 100 : 0.4
      })
    })
  )
  for (let i = 0; i < 16; i++)
    b.line(wedge(cx, cy, 112, 380, -122 + i * 2, -120 + i * 2), null, 0, {
      fill: 'amb',
      o: Math.round(0.016 * i * 1000) / 1000
    })
  for (let h = 0; h < 24; h++) {
    const l = h % 6 === 0
    b.line(`M${pol(cx, cy, 384, -90 + h * 15)}L${pol(cx, cy, l ? 404 : 394, -90 + h * 15)}`, 'sec', l ? 6 : 3)
  }
  for (const a of [-120, -30]) b.line(`M${pol(cx, cy, 112, a)}L${pol(cx, cy, 398, a)}`, 'amb', 5, { g: 'glowB' })
  b.line(`M${cx} ${cy}V${cy - 380}`, 'amb', 5, { g: 'glowB' })
  b.add(
    `<g transform="translate(${cx} ${cy}) rotate(-45) scale(4.6) translate(-12 -12)"><path fill="${C.phos}" d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></g>`
  )
  const o = { ls: -6 }
  b.text('12 AM', cx, 12, 42, 'b612', 'phos', { ...o, c: 1 })
  b.text('12 PM', cx, 866, 42, 'b612', 'sec', { ...o, c: 1 })
  b.text('6 AM', 1014, 436, 42, 'b612', 'sec', o)
  b.text('6 PM', 188, 436, 42, 'b612', 'sec', { ...o, r: 1 })
  b.text('Night Radar', 1170, 64, 62, 'b612b', 'phos', { ...o, g: 'glowA' })
  b.text(r.period.label, 1170, 142, 43, 'b612', 'sec', o)
  b.line('M1170 204H1700M1170 590H1700', 'mid', 2)
  b.text(pct(sum([...night].map((h) => H[h])) / tot), 1164, 208, 270, 'jersey', 'amb', { g: 'glowB' })
  b.text('of Prompts Land', 1170, 462, 46, 'b612', 'phos', o)
  b.text('10 PM – 4 AM', 1170, 518, 46, 'b612b', 'amb', o)
  ;[
    ['Busiest', hour(H.indexOf(Math.max(...H)))],
    ['Quietest', hour(H.indexOf(Math.min(...H)))],
    ['All-Nighters', r.habits.allNighters]
  ].forEach(([k, v], i) => {
    b.text(k, 1170, 612 + i * 60, 46, 'b612', 'sec', o)
    b.text(v, 1700, 612 + i * 60, 46, 'b612b', 'phos', { ...o, r: 1 })
  })
  b.text('Center Jan, Edge Dec', 1170, 812, 42, 'b612', 'idle', o)
  return frame(b, r, P)
}
export function terrain(r, P) {
  const b = new Board(C),
    D = r.agents.daily,
    pk = Math.max(...D),
    pi = D.indexOf(pk)
  const steps = [10, 9, 8, 7, 6, 5].flatMap((e) => [5, 3, 2, 1].map((q) => q * 10 ** e))
  const lim = steps.find((s) => D.filter((v) => v > s).length >= 10) || 1e5,
    hot = D.filter((v) => v > lim).length
  let k = 0
  const G = LEN.map((n) => {
    const q = D.slice(k, k + n)
    k += n
    return q
  })
  const ST = 39,
    x0 = (m) => 90 + (11 - m) * 26,
    by = (m) => 800 - (11 - m) * 30,
    S = Math.min(...G.map((q, m) => (by(m) - 350) / Math.max(1, ...q))),
    pt = (m, d) => [x0(m) + d * ST, Math.round((by(m) - G[m][d] * S) * 10) / 10],
    col = (v) => (v > lim ? ['amb', 3.2] : v > lim * 0.15 ? ['phos', 2.4] : ['mid', 2])
  for (let m = 0; m < 11; m++)
    for (let d = 0; d < Math.min(LEN[m], LEN[m + 1]) - 1; d++) {
      const [c, w] = col(Math.max(G[m][d], G[m][d + 1], G[m + 1][d], G[m + 1][d + 1]))
      b.line(`M${pt(m, d)}L${pt(m, d + 1)}L${pt(m + 1, d + 1)}L${pt(m + 1, d)}Z`, c, w, {
        fill: '#122420',
        fo: 0.88,
        o: c === 'mid' ? 0.75 : 0.95
      })
    }
  b.line(`M${x0(11)} ${by(11)}L${G[11].map((_, d) => pt(11, d)).join('L')}L${x0(11) + 30 * ST} ${by(11)}Z`, 'phos', 4, {
    fill: '#122420',
    fo: 0.9,
    g: 'glowA'
  })
  G[11].forEach((v, d) => {
    const [x, y] = pt(11, d)
    if (by(11) - y > 4) b.line(`M${x} ${by(11)}V${y}`, col(v)[0], v > lim ? 6 : 3, { o: v > lim ? 1 : 0.5 })
  })
  const o = { ls: -6 }
  b.text('Terrain Ahead', 76, 50, 62, 'b612b', 'phos', { ...o, g: 'glowA' })
  b.text(r.period.label, 1700, 58, 43, 'b612', 'sec', { ...o, r: 1 })
  const n = b.text(hot, 70, 122, 230, 'jersey', 'amb', { g: 'glowB' })
  b.text(hot === 1 ? 'Day Above' : 'Days Above', n.end + 30, 152, 60, 'b612b', 'phos', o)
  b.text(`${short(lim)} Tokens`, n.end + 30, 226, 60, 'b612b', 'phos', o)
  ;[0, 3, 6, 9, 11].forEach((m) => b.text(MON[m], x0(m) + 30 * ST + 26, by(m) - 30, 42, 'b612', 'sec', o))
  b.text('Day 1', x0(11), 816, 42, 'b612', 'sec', o)
  b.text('31', x0(11) + 30 * ST + 14, 816, 42, 'b612', 'sec', { ...o, r: 1 })
  b.text('Highest Peak', 1700, 128, 46, 'b612', 'phos', { ...o, r: 1 })
  b.text(short(pk), 1700, 170, 140, 'jersey', 'amb', { r: 1, g: 'glowB' })
  b.text(dayLabel(pi), 1700, 296, 46, 'b612', 'sec', { ...o, r: 1 })
  return frame(b, r, P)
}
export function voice(r, P) {
  const b = new Board(C),
    w8 = r.habits.words.slice(0, 8),
    mx = Math.max(...w8.flatMap((w) => w.weekly))
  b.circle(98, 78, 20, 'amb', { g: 'glowB' })
  b.text('Things I Told My Agents', 142, 38, 82, 'vt', 'amb', { g: 'glowB' })
  b.text(r.period.label, 1700, 54, 56, 'vt', 'amb', { r: 1, o: 0.8 })
  b.rect(76, 128, 1624, 3, 'amb', { o: 0.5 })
  w8.forEach((w, i) => {
    const y = 180 + i * 74,
      polite = /^(thank|sorry)/.test(w.word),
      c = polite ? 'phos' : 'amb',
      g = polite ? 'glowA' : 'glowB'
    b.text(w.word, 76, y - 36, 66, 'vt', c, { g, fit: 306 })
    w.weekly.forEach((v, q) => {
      const h = Math.max((v / mx) * 72, 3)
      b.rect(400 + q * 21, y - h / 2, 14, h, c, v ? { g } : { o: 0.35 })
    })
    b.text(n0(w.total), 1700, y - 40, 78, 'vt', c, { r: 1, g })
  })
  ;[
    ['Jan', 0],
    ['Apr', 13],
    ['Jul', 26],
    ['Oct', 39],
    ['Dec', 48]
  ].forEach(([m, i]) => b.text(m, 400 + i * 21, 742, 48, 'vt', 'amb', { o: 0.8 }))
  b.rect(76, 796, 1624, 3, 'amb', { o: 0.5 })
  const ty = w8.find((w) => w.word === 'thank you')?.total,
    q = ty && Math.round(r.habits.please / ty)
  b.text(
    q > 1 ? `1 thank you for every ${q} pleases` : `${n0(r.habits.prompts)} prompts sent`,
    76,
    812,
    64,
    'vt',
    'phos',
    { g: 'glowA' }
  )
  b.text('Prompts per Week', 1700, 820, 48, 'vt', 'amb', { r: 1, o: 0.8 })
  return frame(b, r, P)
}
const INV = [
  [
    '###########',
    '#.........#',
    '#.##...##.#',
    '#.##...##.#',
    '#.........#',
    '###########',
    '..#.....#..',
    '.##.....##.'
  ],
  ['...#####...', '..#######..', '.##.###.##.', '.#########.', '..#######..', '.#.#.#.#.#.', '#..#...#..#'],
  ['#.........#', '.#..###..#.', '..#######..', '.###.#.###.', '..#######..', '.#..###..#.', '#.........#']
]
export function invaders(r, P) {
  const b = new Board(C),
    ag = r.agents.byAgent,
    g = [ag[0]?.tokens || 0, ag[1]?.tokens || 0, sum(ag.slice(2).map((q) => q.tokens))]
  let unit = 1e3
  outer: for (let e = 3; e < 13; e++)
    for (const m of [1, 2, 5]) {
      unit = m * 10 ** e
      if (Math.round(g[0] / unit) <= 66 && Math.round(g[1] / unit) <= 16 && Math.round(g[2] / unit) <= 16) break outer
    }
  const D = r.agents.daily,
    pk = Math.max(...D),
    t = (s, x, y, z, k, o) => b.text(s, x, y, z, 'p2', k, o)
  t('STREAK', 76, 44, 34, 'sec')
  t(`${r.habits.streakDays} DAYS`, 76, 90, 44, 'phos', { g: 'glowA' })
  t('HI-SCORE', 888, 44, 34, 'sec', { c: 1 })
  t(`${short(pk)} ON ${dayLabel(D.indexOf(pk)).toUpperCase()}`, 888, 90, 44, 'amb', { c: 1, g: 'glowB' })
  t('LEVEL', 1700, 44, 34, 'sec', { r: 1 })
  t(r.period.year, 1700, 90, 44, 'phos', { r: 1, g: 'glowA' })
  t(`${ag[0].name.toUpperCase()} ${short(g[0])}`, 76, 176, 38, 'phos', { fit: 760 })
  t(`1 INVADER = ~${short(unit)} TOKENS`, 1700, 178, 34, 'sec', { r: 1, fit: 800 })
  const put = (s, n, y0, k) => {
    for (let i = 0; i < n; i++) b.sprite(INV[s], 76 + (i % 22) * 74, y0 + Math.floor(i / 22) * 64, 5, { '#': k })
  }
  const n = Math.round(g[0] / unit),
    rows = Math.ceil(n / 22)
  put(0, n, 238 + (3 - rows) * 34, 'phos')
  put(1, Math.round(g[1] / unit), 438, 'amb')
  put(2, Math.round(g[2] / unit), 506, 'sec')
  if (g[1]) t(`${ag[1].name.toUpperCase()} ${short(g[1])}`, 1700, 438, 40, 'amb', { r: 1, fit: 420 })
  if (g[2]) t(`OTHERS ${short(g[2])}`, 1700, 506, 40, 'sec', { r: 1, fit: 420 })
  t('INSERT TOKEN', 888, 604, 98, 'amb', { c: 1, g: 'glowB' })
  t(`TO CONTINUE IN ${r.period.year + 1}`, 888, 724, 46, 'phos', { c: 1, g: 'glowA' })
  b.sprite(
    [
      '......#......',
      '......#......',
      '.....###.....',
      '.....###.....',
      '..#########..',
      '#############',
      '.....###.....',
      '.....###.....',
      '....#####....',
      '...##.#.##...'
    ],
    138.5,
    736,
    6,
    { '#': 'phos' },
    { g: 'glowA' }
  )
  for (const y of [582, 650]) b.rect(174.5, y, 6, 38, 'phos', { g: 'glowA' })
  b.sprite(['..##', '.##.', '##..', '.##.', '..##', '.##.', '##..'], 1580, 640, 6, { '#': 'amb' }, { g: 'glowB' })
  b.rect(76, 808, 1624, 5, 'phos')
  t(`${r.habits.allNighters} ALL-NIGHTERS SURVIVED`, 76, 834, 34, 'phos')
  t('1 JAN - 31 DEC', 1700, 834, 34, 'sec', { r: 1 })
  return frame(b, r, P)
}
