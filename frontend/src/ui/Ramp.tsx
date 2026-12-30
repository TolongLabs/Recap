// Only the active loading and drag indicators repeat.
export function observeActivity(element: HTMLElement | null) {
  if (!element) return
  let visible = true
  const update = () => element.toggleAttribute('data-paused', document.hidden || !visible)
  const observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    update()
  })
  observer.observe(element)
  document.addEventListener('visibilitychange', update)
  update()
  return () => {
    observer.disconnect()
    document.removeEventListener('visibilitychange', update)
    element.removeAttribute('data-paused')
  }
}

export function Ramp() {
  return (
    <span ref={observeActivity} aria-hidden="true" className="ui-ramp inline-flex items-center gap-1">
      <i className="rounded-full" />
      <i className="rounded-full" />
      <i className="rounded-full" />
    </span>
  )
}
