import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { TEMPLATES, type Recap } from '@recap/core'
import { hasNumbers, type State, type Action } from '../state'
import { Lockup, Notice, StepDots } from '../ui'
import { observeActivity } from '../ui/Ramp'
import { ChooseStep } from './ChooseStep'
import { NumbersStep } from './NumbersStep'
import { TemplateStep } from './TemplateStep'
import './panel.css'

type Props = {
  state: State
  send(action: Action): void
  onHome(): void
  onFinish(): void
  onDownload(): void
  onViewCard(): void
  onWarmFinish(): void
  titleRef: RefObject<HTMLHeadingElement | null>
}

export function Panel(props: Props) {
  const { state, send, onHome, titleRef } = props
  const [phone, setPhone] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(width < 640px)').matches
  )
  const [github, setGithub] = useState(false)
  const [step, show] = useState(state.step)
  const [original, save] = useState(state.recap)
  const [invalid, markInvalid] = useState(false)
  const [notice, notify] = useState('')
  const middle = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  const leaving = step !== state.step
  const building = state.poster === 'still-building'
  useEffect(() => {
    const query = window.matchMedia('(width < 640px)')
    function resize() {
      setPhone(query.matches)
    }
    query.addEventListener('change', resize)
    if (first.current && query.matches && state.step === 'poster' && state.recap.sample && !building)
      send({ type: 'poster', to: 'still-building' })
    first.current = false
    return () => query.removeEventListener('change', resize)
  }, [send, state.step, state.recap.sample, building])
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/health', { signal: controller.signal })
      .then(async (response) => {
        if (response.ok && (await response.json()).github === true && !controller.signal.aborted) setGithub(true)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])
  useLayoutEffect(() => {
    if (!leaving) return
    const finish = () => {
      show(state.step)
      markInvalid(false)
    }
    const node = middle.current
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches || state.drawer === 'closed') {
      finish()
      return
    }
    const animation = node.getAnimations().find((a) => a instanceof CSSAnimation && a.animationName === 'panel-leave')
    if (!animation) {
      finish()
      return
    }
    let active = true
    void animation.finished.then(
      () => {
        if (active) finish()
      },
      () => {
        if (active) finish()
      }
    )
    return () => {
      active = false
    }
  }, [leaving, state.step, state.drawer])
  const previous = useRef(step)
  useLayoutEffect(() => {
    if (previous.current === step) return
    previous.current = step
    if (middle.current) middle.current.scrollTop = 0
    titleRef.current?.focus({ preventScroll: true })
  }, [step, titleRef])

  function ready(recap: Recap, typed = false) {
    if (!hasNumbers({ poster: state.poster, recap })) {
      send({ type: 'error', error: { where: 'file', message: 'Choose a file with your own numbers for this poster.' } })
      return
    }
    save(recap)
    send({ type: 'recap', recap })
    const open = TEMPLATES.filter((t) => t.poster === state.poster && t.ready(recap))
    const fallback = open[0]
    if (fallback && !open.some((t) => t.id === state.template[state.poster])) {
      send({ type: 'template', id: fallback.id })
      notify(`Selected ${fallback.name} because your previous template needs more data.`)
    } else notify('')
    send({ type: 'step', to: typed ? 'template' : 'numbers' })
  }
  const computer = phone && (building ? !github : state.source !== 'type')
  const title =
    step === 'numbers'
      ? 'Check Your Numbers'
      : step === 'template'
        ? 'Pick a Template'
        : !phone
          ? 'Choose Your Poster'
          : computer
            ? 'Finish on Your Computer'
            : building
              ? 'Still Building'
              : 'Type My Numbers'
  return (
    <section
      ref={observeActivity}
      className="recap-panel text-primary"
      data-phone={phone}
      data-switch={phone && step === 'poster'}
      data-link={computer && !building && step === 'poster'}
    >
      <header>
        <Lockup tone="ink" onClick={onHome} />
        <StepDots
          step={step}
          enabled={
            !hasNumbers(state) ? ['poster'] : invalid ? ['poster', 'numbers'] : ['poster', 'numbers', 'template']
          }
          onStep={(to) => send({ type: 'step', to })}
        />
      </header>
      <div key={step} ref={middle} className="panel-middle" inert={leaving} data-leaving={leaving}>
        <h2 tabIndex={-1} ref={titleRef}>
          {title}
        </h2>
        {step === 'poster' ? (
          <ChooseStep state={state} send={send} phone={phone} github={github} onReady={ready} />
        ) : step === 'numbers' ? (
          <NumbersStep state={state} send={send} original={original} onInvalid={markInvalid} />
        ) : (
          <TemplateStep {...props} />
        )}
      </div>
      {notice && <Notice kind="info">{notice}</Notice>}
    </section>
  )
}
