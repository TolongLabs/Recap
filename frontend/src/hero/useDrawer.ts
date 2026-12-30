import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { State } from '../state.ts'

const SNAP = 0.35
const REST = 140
const TOUCH = ['touchstart', 'touchend', 'touchcancel'] as const
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Scrolling drives --drawer from 0 (hero covers the window) to 1 (hero gone) on the root element.
 * Letting go settles it to one end. Only then does `onChange` run, and the page stops being scrollable.
 */
export function useDrawer(
  root: RefObject<HTMLElement | null>,
  drawer: State['drawer'],
  onChange: (to: State['drawer']) => void
) {
  const progress = useRef(drawer === 'open' ? 1 : 0)
  const frame = useRef(0)
  const settling = useRef(false)

  const paint = useCallback(
    (value: number) => {
      progress.current = value
      root.current?.style.setProperty('--drawer', value.toFixed(4))
      root.current?.toggleAttribute('data-lifted', value > 0)
    },
    [root]
  )

  const settle = useCallback(
    (to: 0 | 1) => {
      cancelAnimationFrame(frame.current)
      settling.current = true
      const from = progress.current
      const length = calm() ? 0 : 320 + 480 * Math.abs(to - from)
      const start = performance.now()
      const step = (now: number) => {
        const t = length ? clamp((now - start) / length) : 1
        paint(from + (to - from) * (1 - (1 - t) ** 4))
        if (t < 1) {
          frame.current = requestAnimationFrame(step)
          return
        }
        settling.current = false
        scrollTo({ top: 0, behavior: 'instant' })
        onChange(to ? 'open' : 'closed')
      }
      frame.current = requestAnimationFrame(step)
    },
    [onChange, paint]
  )

  useEffect(() => {
    if (drawer === 'open') return
    let watch = 0
    let touching = false
    // Settles once the page has been still for a moment. Counting frames as well as time means a
    // slow computer that stutters mid-scroll is not mistaken for someone letting go.
    const rest = () => {
      cancelAnimationFrame(watch)
      if (touching || settling.current || progress.current <= 0) return
      const since = performance.now()
      let frames = 0
      const look = () => {
        if (++frames < 8 || performance.now() - since < REST) watch = requestAnimationFrame(look)
        else settle(progress.current > SNAP ? 1 : 0)
      }
      watch = requestAnimationFrame(look)
    }
    const onTouch = (event: TouchEvent) => {
      touching = event.touches.length > 0
      rest()
    }
    const onScroll = () => {
      if (settling.current) return
      const now = clamp(scrollY / innerHeight)
      paint(now)
      if (now >= 0.995) settle(1)
      else rest()
    }
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('button, a, input')
      if (typing || !['Enter', ' ', 'PageDown', 'ArrowDown'].includes(event.key)) return
      event.preventDefault()
      settle(1)
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('keydown', onKey)
    for (const name of TOUCH) addEventListener(name, onTouch, { passive: true })
    return () => {
      cancelAnimationFrame(watch)
      removeEventListener('scroll', onScroll)
      removeEventListener('keydown', onKey)
      for (const name of TOUCH) removeEventListener(name, onTouch)
    }
  }, [drawer, paint, settle])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return { open: () => settle(1), close: () => settle(0) }
}
