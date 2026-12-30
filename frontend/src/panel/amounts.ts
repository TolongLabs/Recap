const powers = { k: 3, m: 6, b: 9 }

export function parseAmount(text: string): number | null {
  const match = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?([kmb]?)$/i.exec(text.trim())
  if (!match) return null
  const [, whole = '', fraction = '', unit = ''] = match
  const places = powers[unit.toLowerCase() as keyof typeof powers] ?? 0
  if (/[1-9]/.test(fraction.slice(places))) return null
  const n = Number(whole.replaceAll(',', '') + fraction.slice(0, places).padEnd(places, '0'))
  return Number.isSafeInteger(n) ? n : null
}

export function formatAmount(n: number): string {
  for (const [unit, divisor] of [
    ['B', 1e9],
    ['M', 1e6],
    ['k', 1e3]
  ] as const) {
    if (n >= divisor && n % (divisor / 100) === 0) return n / divisor + unit
  }
  return n.toLocaleString('en-US')
}

/** For reading only: at most three figures and a unit. Fields use `formatAmount`, which is exact. */
export function shortAmount(n: number): string {
  for (const [unit, divisor] of [
    ['B', 1e9],
    ['M', 1e6],
    ['K', 1e3]
  ] as const) {
    // The rounding margin keeps 999.96M from reading as 1000M.
    if (n >= divisor * 0.99995) {
      const value = n / divisor
      return (value >= 100 ? Math.round(value).toString() : value.toFixed(1).replace(/\.0$/, '')) + unit
    }
  }
  return n.toLocaleString('en-US')
}
