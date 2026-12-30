import { useEffect, useState } from 'react'

const SIGNS = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const

/**
 * False while the hero is still loading, so the dashboard's artwork never competes with it.
 * Turns true at the first sign of interest, or once the page has been quiet for a moment.
 */
export function useAwake(now: boolean): boolean {
  const [awake, setAwake] = useState(now)
  useEffect(() => {
    if (awake) return
    const wake = () => setAwake(true)
    let timer = 0
    const loaded = () => (timer = window.setTimeout(wake, 2500))
    if (document.readyState === 'complete') loaded()
    else addEventListener('load', loaded, { once: true })
    for (const sign of SIGNS) addEventListener(sign, wake, { once: true, passive: true })
    return () => {
      clearTimeout(timer)
      removeEventListener('load', loaded)
      for (const sign of SIGNS) removeEventListener(sign, wake)
    }
  }, [awake])
  return awake
}
