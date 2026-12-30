import { useEffect } from 'react'
import type { Action, Step } from './state.ts'

const ORDER: Step[] = ['poster', 'numbers', 'template']
const stepOf = (value: unknown): Step =>
  ORDER.find((step) => step === (value as { step?: Step } | null)?.step) ?? 'poster'

/** Each step forward is a history entry, so the browser's Back button goes to the previous step. */
export function useStepHistory(step: Step, send: (action: Action) => void) {
  useEffect(() => {
    // A reload starts again from the first step, whatever the old entry said.
    history.replaceState({ step: 'poster' }, '')
    const onPop = (event: PopStateEvent) => send({ type: 'step', to: stepOf(event.state) })
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [send])

  useEffect(() => {
    const shown = stepOf(history.state)
    if (shown === step) return
    if (ORDER.indexOf(step) > ORDER.indexOf(shown)) history.pushState({ step }, '')
    else history.replaceState({ step }, '')
  }, [step])
}
