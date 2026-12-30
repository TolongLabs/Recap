export type Font =
  'b612' | 'b612b' | 'vt' | 'p2' | 'share' | 'jersey' | 'g5' | 'g6' | 'g7' | 'g9' | 'bar5' | 'bar6' | 'plex'
export type Glow = 'glowA' | 'glowB'
export type DrawOptions = { g?: Glow | undefined; o?: number }
export type TextOptions = DrawOptions & {
  ls?: number
  fit?: number
  keepTop?: boolean
  c?: number | boolean
  r?: number | boolean
}
export type ShapeOptions = DrawOptions & { s?: string; sw?: number; rx?: number }
export type LineOptions = DrawOptions & { fill?: string; fo?: number; cap?: 'butt' | 'round' | 'square' }
export type TextBox = { x: number; w: number; end: number; size: number }
export const FONT_FILES: Record<Font, string>
export const fonts: Partial<
  Record<
    Font,
    {
      unitsPerEm: number
      charToGlyphIndex(s: string): number
      getAdvanceWidth(s: string, size: number, options?: object): number
    }
  >
>
export function setFont(key: string, buffer: ArrayBuffer): void
export function esc(s: unknown): string
export function measure(s: string, size: number, font: Font, ls?: number): number
export class Board {
  constructor(colors: Record<string, string>)
  c: Record<string, string>
  out: Record<'base' | Glow, string[]>
  col(k: string): string
  add(x: string, g?: Glow | 'base'): void
  text(s: string | number, x: number, y: number, size: number, font: Font, k: string, o?: TextOptions): TextBox
  rect(x: number, y: number, w: number, h: number, k: string | null, o?: ShapeOptions): void
  line(d: string, k: string | null, w: number, o?: LineOptions): void
  circle(x: number, y: number, r: number, k: string | null, o?: ShapeOptions): void
  sprite(rows: readonly string[], x: number, y: number, s: number, map: Record<string, string>, o?: DrawOptions): void
  body(): string
}
export const DEFS: string
export function n0(v: number): string
export function big(v: number): [number, 'B' | 'M' | 'K' | '']
export function short(v: number, d?: number): string
export function pct(v: number): string
export function hour(h: number): string
export const MON: readonly string[]
export const LEN: readonly number[]
export function dayLabel(i: number): string
