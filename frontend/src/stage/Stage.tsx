import { TEMPLATES, type Recap } from '@recap/core'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { initialState, type Action, type State } from '../state'
import { Notice } from '../ui/Notice'
import { drawArt, type Art } from './drawPoster'
import { PosterArt } from './PosterArt'
import { Thumbs } from './Thumbs'
import './stage.css'

type Props = {
  state: State
  send: (action: Action) => void
  posterRef: RefObject<HTMLDivElement | null>
}

function idle(draw: () => void) {
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(draw, { timeout: 1000 })
    return () => window.cancelIdleCallback(handle)
  }
  const handle = window.setTimeout(draw, 0)
  return () => window.clearTimeout(handle)
}

/** Every sample poster is a ready-made image. Only someone's own numbers need drawing. */
const SAMPLES = new Map<string, Art>(
  TEMPLATES.map(({ id }) => [id, { large: `/previews/${id}.webp`, small: `/previews/${id}-small.webp` }])
)

// The large image and the row come from one drawing. A selection change promotes a queued draw.
function useArt({ poster, recap }: State, selected: string | undefined, send: Props['send']) {
  const cache = useRef(new Map<string, Art>())
  const [images, setImages] = useState<{ poster: State['poster']; recap: Recap; urls: Map<string, Art> }>()

  useEffect(() => {
    const urls = cache.current
    return () => {
      for (const art of urls.values()) for (const url of [art.large, art.small]) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [poster, recap])

  useEffect(() => {
    if (!selected || recap.sample) return
    const urls = cache.current
    const queue = TEMPLATES.filter((t) => t.poster === poster && t.ready(recap) && t.id !== selected && !urls.has(t.id))
    let cancelled = false
    let cancelIdle: (() => void) | undefined

    function next() {
      const item = queue.shift()
      if (item) cancelIdle = idle(() => draw(item.id))
    }

    async function draw(id: string) {
      try {
        const art = await drawArt(id, recap)
        if (cancelled) {
          for (const url of [art.large, art.small]) URL.revokeObjectURL(url)
          return
        }
        urls.set(id, art)
        setImages({ poster, recap, urls: new Map(urls) })
      } catch (error) {
        if (cancelled) return
        const message = error instanceof Error ? error.message : String(error)
        send({ type: 'error', error: { where: 'render', message } })
      }
      next()
    }

    if (urls.has(selected)) next()
    else void draw(selected)
    return () => {
      cancelled = true
      cancelIdle?.()
    }
  }, [poster, recap, selected, send])

  if (recap.sample) return SAMPLES
  return images?.poster === poster && images.recap === recap ? images.urls : undefined
}

type Shown = { poster: State['poster']; url?: string; gone?: { poster: State['poster']; url: string } }
const shapeOf = (poster: State['poster']) => (poster === 'one-last-run' ? 'portrait' : 'landscape')

export function Stage({ state, send, posterRef }: Props) {
  const { poster, recap } = state
  const templates = TEMPLATES.filter((t) => t.poster === poster)
  const chosen = state.template[poster]
  const selected = templates.find((t) => t.id === chosen && t.ready(recap)) ?? templates.find((t) => t.ready(recap))
  const urls = useArt(state, selected?.id, send)
  const shape = shapeOf(poster)
  const url = selected && urls?.get(selected.id)?.large

  // The poster that was here slides out while the other one slides in.
  const [shown, setShown] = useState<Shown>({ poster, url })
  if (shown.poster !== poster)
    setShown({ poster, url, gone: shown.url ? { poster: shown.poster, url: shown.url } : undefined })
  else if (url && shown.url !== url) setShown({ ...shown, url })
  const way = poster === 'still-building' ? 'next' : 'back'

  // Both posters are ready before anyone switches.
  useEffect(
    () =>
      idle(() => {
        for (const id of Object.values(initialState.template)) new Image().src = SAMPLES.get(id)!.large
      }),
    []
  )

  const [notice, setNotice] = useState('')
  const fallback = selected && selected.id !== chosen
  if (fallback && notice !== selected.name) setNotice(selected.name)
  useEffect(() => {
    if (!fallback) return
    send({ type: 'template', id: selected.id })
  }, [fallback, selected, send])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])

  return (
    <section className="poster-stage rounded-stage" data-shape={shape} aria-label="Poster preview">
      <div className="stage-layout">
        <div className="stage-space">
          {shown.gone && (
            <div
              key={`${shown.gone.poster}-gone`}
              className="stage-poster stage-gone"
              data-shape={shapeOf(shown.gone.poster)}
              data-way={way}
              aria-hidden="true"
              onAnimationEnd={() => setShown(({ poster, url }) => ({ poster, url }))}
            >
              <div className="stage-art">
                <img src={shown.gone.url} alt="" />
              </div>
            </div>
          )}
          <div key={poster} ref={posterRef} className="stage-poster" data-shape={shape} data-way={shown.gone && way}>
            {selected ? (
              url && (
                <PosterArt
                  url={url}
                  alt={`${recap.person.name}, ${recap.period.label}: ${selected.name} ${shape === 'portrait' ? 'coding agent' : 'GitHub'} recap`}
                  side={templates.indexOf(selected) < 2 ? 'left' : templates.indexOf(selected) > 2 ? 'right' : 'bottom'}
                />
              )
            ) : (
              <p role="status">Add your numbers to open a template.</p>
            )}
          </div>
        </div>
        {notice && (
          <div className="stage-notice" key={notice}>
            <Notice kind="info">Your previous template is locked. Switched to {notice}.</Notice>
          </div>
        )}
        <Thumbs key={poster} state={state} selected={selected?.id} urls={urls} send={send} />
      </div>
    </section>
  )
}
