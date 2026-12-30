import type { Recap } from '@recap/core'

export type Plates = { cockpit: string; glass: string; campus: string }
export const POSTERS: Record<string, (recap: Recap, plates: Plates) => string>
export const FONT_FILES: Record<string, string>
export function setFont(key: string, buffer: ArrayBuffer): void
