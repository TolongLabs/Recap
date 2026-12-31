import { useEffect, useRef, useState } from 'react'
import { sample } from '@recap/core/sample'
import type { Recap } from '@recap/core'
import { Button, Field } from '../ui'
import { lookupUser } from './lookup'

type Props = { phone: boolean; message?: string; onError(message: string): void; onReady(recap: Recap): void }
export function UsernameSource({ phone, message, onError, onReady }: Props) {
  const [login, setLogin] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function lookup() {
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    const result = await lookupUser(login, controller.signal)
    if (controller.signal.aborted) return
    setBusy(false)
    if ('message' in result) onError(result.message)
    else onReady({ version: 1, sample: false, period: sample.period, agents: null, habits: null, ...result })
  }
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault()
        if (!busy) void lookup()
      }}
    >
      <Field
        label="GitHub Username"
        mono
        value={login}
        placeholder="yourname"
        error={busy ? undefined : message}
        onChange={(v) => {
          request.current?.abort()
          setBusy(false)
          setLogin(v)
        }}
      />
      <p className="ui-small text-secondary" role="status">
        {busy ? (
          'Reading your year from GitHub. This takes a few seconds, or about 20 for a very busy year.'
        ) : (
          <>
            Shows public work only. To add private work,{' '}
            {phone ? 'open this site on your computer.' : 'ask your agent or run the command.'}
          </>
        )}
      </p>
      <footer>
        <Button type="submit" busy={busy} disabled={!login.trim()}>
          {busy ? 'Reading GitHub' : 'Build My Poster'}
        </Button>
      </footer>
    </form>
  )
}
