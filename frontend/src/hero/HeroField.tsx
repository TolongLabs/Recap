import { useEffect, useRef, useState } from 'react'
import { startField, type Field } from './field.ts'

const TALL = '(max-aspect-ratio: 1/1)'
const CALM = '(prefers-reduced-motion: reduce)'

function useMedia(query: string): boolean {
  const [matches, setMatches] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => setMatches(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

export function HeroField({ running }: { running: boolean }) {
  const field = useRef<Field | null>(null)
  const wanted = useRef(running)
  const canvas = useRef<HTMLCanvasElement>(null)
  const tall = useMedia(TALL)
  const calm = useMedia(CALM)

  useEffect(() => {
    let gone = false
    const image = new Image()
    image.src = tall ? '/art/hero-tall.webp' : '/art/hero-wide.webp'
    image
      .decode()
      .then(() => {
        if (gone || !canvas.current) return
        field.current = startField(canvas.current, image, calm)
        field.current?.run(wanted.current)
      })
      .catch(() => console.warn('The hero painting did not load.'))
    return () => {
      gone = true
      field.current?.stop()
      field.current = null
    }
  }, [tall, calm])

  useEffect(() => {
    wanted.current = running
    field.current?.run(running)
  }, [running])

  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
}
