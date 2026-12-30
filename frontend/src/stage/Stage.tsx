import { TEMPLATES, type Recap } from '@recap/core'
import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Action, State } from '../state'
import { Notice } from '../ui/Notice'
import { drawPoster } from './drawPoster'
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

// The large image and row share URLs. A selection change promotes a queued draw.
function useArt({ poster, recap }: State, selected: string | undefined, send: Props['send']) {
  const cache = useRef(new Map<string, string>())
  const [images, setImages] = useState<{ poster: State['poster']; recap: Recap; urls: Map<string, string> }>()

  useEffect(() => {
    const urls = cache.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [poster, recap])

  useEffect(() => {
    if (!selected) return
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
        const svg = await drawPoster(id, recap)
        if (cancelled) return
        const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
        urls.set(id, url)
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

  return images?.poster === poster && images.recap === recap ? images.urls : undefined
}

export function Stage({ state, send, posterRef }: Props) {
  const { poster, recap } = state
  const templates = TEMPLATES.filter((t) => t.poster === poster)
  const chosen = state.template[poster]
  const selected = templates.find((t) => t.id === chosen && t.ready(recap)) ?? templates.find((t) => t.ready(recap))
  const urls = useArt(state, selected?.id, send)
  const shape = poster === 'one-last-run' ? 'portrait' : 'landscape'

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
          <div ref={posterRef} className="stage-poster">
            {selected ? (
              urls && (
                <PosterArt
                  key={poster}
                  url={urls.get(selected.id)}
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
        <Thumbs state={state} selected={selected?.id} urls={urls} send={send} />
      </div>
    </section>
  )
}
