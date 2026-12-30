import { useCallback, useEffect, useReducer, useRef } from 'react'
import { Hero } from './hero/Hero.tsx'
import { useDrawer } from './hero/useDrawer.ts'
import { initialState, reduce, type State } from './state.ts'

const start = (): State => (location.hash === '#make' ? { ...initialState, drawer: 'open' } : initialState)

export function App() {
  const [state, send] = useReducer(reduce, undefined, start)
  const root = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const change = useCallback((to: State['drawer']) => {
    moved.current = true
    send({ type: 'drawer', to })
  }, [])
  const { open, close } = useDrawer(root, state.drawer, change)
  const isOpen = state.drawer === 'open'

  useEffect(() => {
    if (isOpen && moved.current) title.current?.focus({ preventScroll: true })
  }, [isOpen])

  return (
    <div
      ref={root}
      data-drawer={state.drawer}
      className="drawer-root"
      style={{ ['--drawer' as string]: isOpen ? 1 : 0 }}
    >
      <Hero hidden={isOpen} onOpen={open} />
      <main inert={!isOpen} className="drawer-under fixed inset-0 h-dvh overflow-hidden bg-page p-10 text-primary">
        <button type="button" onClick={close} className="cursor-pointer text-lg font-medium">
          Re:26 × TolongLabs
        </button>
        <h2 ref={title} tabIndex={-1} className="mt-10 text-4xl font-medium tracking-tight outline-none">
          Choose Your Poster
        </h2>
      </main>
      {isOpen ? null : <div aria-hidden="true" className="h-[200svh]" />}
    </div>
  )
}
