import { useEffect, useRef, useState } from 'react'
import type { PosterId, Recap } from '@recap/core'
import { Button, CodeBox, DropZone } from '../ui'
import { commandFor } from './prompts'
import { readRecapFile } from './readFile'

type Props = {
  poster: PosterId
  template: string
  message?: string
  onError(message: string): void
  onReady(recap: Recap): void
}
export function CommandSource({ poster, template, message, onError, onReady }: Props) {
  const [busy, setBusy] = useState(false)
  const drop = useRef<HTMLDivElement>(null)
  const read = useRef(0)
  useEffect(
    () => () => {
      read.current++
    },
    []
  )
  async function accept(file: File) {
    const id = ++read.current
    setBusy(true)
    const result = await readRecapFile(file)
    if (id !== read.current) return
    setBusy(false)
    if ('message' in result) onError(result.message)
    else onReady(result.recap)
  }
  return (
    <>
      <CodeBox kind="command" title="Run in a Terminal" text={commandFor(poster, template)} />
      <div ref={drop}>
        <DropZone
          state={busy ? 'reading' : message ? 'error' : 'idle'}
          message={busy ? undefined : message}
          onFile={accept}
        />
      </div>
      <footer>
        <Button
          variant="secondary"
          icon="upload"
          disabled={busy}
          onClick={() => drop.current?.querySelector('input')?.click()}
        >
          Choose File
        </Button>
      </footer>
    </>
  )
}
