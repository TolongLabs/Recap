import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { State } from '../state.ts'

const SNAP = 0.35
/** How far the hero must be pulled back down before letting go brings it all the way. */
const PULL = 0.12
const REST = 140
const TOUCH = ['touchstart', 'touchend', 'touchcancel'] as const
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** True when something under the pointer can itself still scroll up. */
function scrollsUp(target: EventTarget | null): boolean {
  for (let node = target instanceof Element ? target : null; node; node = node.parentElement)
    if (node.scrollTop > 0 && node !== document.documentElement) return true
  return false
}

function place(root: RefObject<HTMLElement | null>, value: number, up: boolean) {
  const node = root.current
  if (!node) return
  const between = value > 0 && value < 1
  node
    .querySelector<HTMLElement>('.drawer-hero')
    ?.style.setProperty(
      'transform',
      `perspective(1600px) translate3d(0, ${(value * -104).toFixed(3)}%, 0) rotateX(${(value * 6).toFixed(3)}deg)`
    )
  node
    .querySelector<HTMLElement>('.drawer-under')
    ?.style.setProperty('transform', `scale(${(0.97 + value * 0.03).toFixed(5)})`)
  node.toggleAttribute('data-lifted', value > 0)
  node.toggleAttribute('data-moving', between)
  node.toggleAttribute('data-gone', value >= 1)
  node.setAttribute('data-heading', up && between ? 'up' : 'down')
}

/**
 * Moves the hero between 0 (covers the window) and 1 (gone), and settles it to one end.
 * Closed, the page scrolls natively and the hero follows it. Open, nothing on the page scrolls, so
 * scrolling up, swiping down or Page Up pulls the hero back.
 */
export function useDrawer(
  root: RefObject<HTMLElement | null>,
  drawer: State['drawer'],
  onChange: (to: State['drawer']) => void
) {
  const progress = useRef(drawer === 'open' ? 1 : 0)
  const frame = useRef(0)
  const settling = useRef(false)
  const [moving, setMoving] = useState(false)

  const paint = useCallback(
    (value: number) => {
      place(root, value, value < progress.current)
      progress.current = value
      setMoving(value > 0 && value < 1)
    },
    [root]
  )

  // Before the first paint, so a link to #make never shows the hero.
  useLayoutEffect(() => paint(progress.current), [paint])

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

  useEffect(() => {
    if (drawer !== 'open') return
    let pulled = 0
    let follow = 0
    let last = 0
    let quiet = 0
    let finger: { x: number; y: number; held: boolean | null } | null = null
    let blocked = 0

    const free = (event: Event) =>
      !settling.current && !(event.target instanceof Element && event.target.closest('dialog, [role=dialog]'))
    const letGo = () => {
      cancelAnimationFrame(follow)
      follow = 0
      const far = pulled > PULL
      pulled = 0
      settle(far ? 0 : 1)
    }
    // Wheel clicks arrive in jumps, so the hero glides after them.
    const glide = (now: number) => {
      const step = Math.min(now - last, 50)
      last = now
      const goal = 1 - clamp(pulled)
      paint(progress.current + (goal - progress.current) * (1 - Math.exp(-step / 55)))
      if (!finger && now - quiet > REST) letGo()
      else follow = requestAnimationFrame(glide)
    }
    const pull = (by: number) => {
      pulled = clamp(pulled + by)
      quiet = performance.now()
      if (follow || !pulled) return
      last = quiet
      follow = requestAnimationFrame(glide)
    }

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || !free(event)) return
      const now = performance.now()
      // A scroll that began inside a list ends at its top. Only the next one pulls the hero.
      if (!pulled && (scrollsUp(event.target) || now - blocked < 220)) {
        blocked = now
        return
      }
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 32 : event.deltaMode ? innerHeight : 1
      if (event.deltaY < 0 || pulled) pull((-event.deltaY * lines) / innerHeight)
    }
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      finger =
        event.touches.length === 1 && touch && free(event) ? { x: touch.clientX, y: touch.clientY, held: null } : null
    }
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!finger || !touch) return
      const [x, y] = [touch.clientX - finger.x, touch.clientY - finger.y]
      if (finger.held === null) {
        if (Math.hypot(x, y) < 8) return
        finger.held = y > Math.abs(x) && !scrollsUp(event.target)
      }
      if (finger.held) pull(y / innerHeight - pulled)
    }
    const onEnd = () => {
      const held = finger?.held
      finger = null
      if (held && follow) letGo()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !free(event)) return
      const busy = event.target instanceof HTMLElement && event.target.closest('button, a, input, pre')
      if (busy || !['PageUp', 'Home', 'ArrowUp'].includes(event.key)) return
      event.preventDefault()
      settle(0)
    }
    addEventListener('wheel', onWheel, { passive: true })
    addEventListener('touchstart', onStart, { passive: true })
    addEventListener('touchmove', onMove, { passive: true })
    addEventListener('touchend', onEnd, { passive: true })
    addEventListener('touchcancel', onEnd, { passive: true })
    addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(follow)
      removeEventListener('wheel', onWheel)
      removeEventListener('touchstart', onStart)
      removeEventListener('touchmove', onMove)
      removeEventListener('touchend', onEnd)
      removeEventListener('touchcancel', onEnd)
      removeEventListener('keydown', onKey)
    }
  }, [drawer, paint, settle])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return { moving, open: () => settle(1), close: () => settle(0) }
}
