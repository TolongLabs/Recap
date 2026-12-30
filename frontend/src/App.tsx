import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { Box } from './finish/CardScene.tsx'
import { FinishDialog, warmFinish } from './finish/FinishDialog.tsx'
import { exportPoster } from './export/index.ts'
import { Hero } from './hero/Hero.tsx'
import { useDrawer } from './hero/useDrawer.ts'
import { Panel } from './panel/Panel.tsx'
import { fileName, POSTER, savePng } from './savePoster.ts'
import { Stage } from './stage/Stage.tsx'
import { initialState, reduce, type State } from './state.ts'
import { Notice } from './ui/index.ts'
import { useAwake } from './useAwake.ts'
import { useStepHistory } from './useStepHistory.ts'

const start = (): State => ({
  ...initialState,
  drawer: location.hash === '#make' ? 'open' : 'closed',
  // A phone cannot read agent logs, so it starts with the poster that needs only a username.
  poster: matchMedia('(max-width: 639px)').matches ? 'still-building' : initialState.poster
})

const boxOf = (node: HTMLElement | null): Box | null => {
  const box = node?.getBoundingClientRect()
  return box && box.width > 0 ? { left: box.left, top: box.top, width: box.width, height: box.height } : null
}

export function App() {
  const [state, send] = useReducer(reduce, undefined, start)
  const [png, setPng] = useState<{ blob: Blob; url: string } | null>(null)
  const [saved, setSaved] = useState('')
  const [from, setFrom] = useState<Box | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const poster = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  const job = useRef(0)

  const change = useCallback((to: State['drawer']) => {
    moved.current = true
    send({ type: 'drawer', to })
  }, [])
  useStepHistory(state.step, send)
  const awake = useAwake(state.drawer === 'open')
  const { open, close } = useDrawer(root, state.drawer, change)
  const isOpen = state.drawer === 'open'

  useEffect(() => {
    if (isOpen && moved.current) title.current?.focus({ preventScroll: true })
  }, [isOpen])

  useEffect(() => () => void (png && URL.revokeObjectURL(png.url)), [png])

  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => setSaved(''), 4000)
    return () => clearTimeout(timer)
  }, [saved])

  // The button that opened the card is gone by the time it closes, so focus goes to the next useful one.
  useEffect(() => {
    if (state.finish === 'closed') root.current?.querySelector<HTMLElement>('.recap-panel footer button')?.focus()
  }, [state.finish])

  // A changed number or template makes any drawing in progress out of date.
  useEffect(() => {
    if (state.finish === 'idle') job.current++
  }, [state.finish])

  const finish = async () => {
    const mine = ++job.current
    send({ type: 'finish', to: 'rendering' })
    try {
      const blob = await exportPoster(state.recap, state.template[state.poster])
      if (mine !== job.current) return
      setPng({ blob, url: URL.createObjectURL(blob) })
      setFrom(boxOf(poster.current))
      send({ type: 'finish', to: 'open' })
    } catch (error) {
      if (mine !== job.current) return
      const message = error instanceof Error ? error.message : 'The poster could not be drawn.'
      send({ type: 'error', error: { where: 'render', message } })
    }
  }

  const download = async () => {
    if (png && (await savePng(png.blob, state.poster))) setSaved(`Saved ${fileName(state.poster)}`)
  }

  const viewCard = () => {
    setFrom(boxOf(poster.current))
    send({ type: 'finish', to: 'open' })
  }

  const { width, height, name } = POSTER[state.poster]
  return (
    <div
      ref={root}
      data-drawer={state.drawer}
      className="drawer-root"
      style={{ ['--drawer' as string]: isOpen ? 1 : 0 }}
    >
      <Hero hidden={isOpen} onOpen={open} />
      <main inert={!isOpen} className="drawer-under dashboard" data-asleep={!awake || undefined}>
        <Panel
          state={state}
          send={send}
          titleRef={title}
          onHome={close}
          onFinish={() => void finish()}
          onDownload={() => void download()}
          onViewCard={viewCard}
          onWarmFinish={warmFinish}
        />
        <div className="dashboard-stage" data-finishing={state.finish === 'open' || undefined}>
          {awake ? <Stage state={state} send={send} posterRef={poster} /> : null}
        </div>
        {saved ? (
          <div className="dashboard-notice">
            <Notice kind="info">{saved}</Notice>
          </div>
        ) : null}
      </main>
      {state.finish === 'open' && png ? (
        <FinishDialog
          image={png.url}
          ratio={width / height}
          alt={`Your ${name} poster`}
          note={`${width} × ${height}, ready for LinkedIn`}
          from={from}
          onDownload={() => void download()}
          onClose={() => send({ type: 'finish', to: 'closed' })}
        />
      ) : null}
      {isOpen ? null : <div aria-hidden="true" className="h-[200svh]" />}
    </div>
  )
}
