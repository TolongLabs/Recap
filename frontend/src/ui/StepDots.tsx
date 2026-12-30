import { Fragment } from 'react'
import type { Step } from '../state'
const steps: Step[] = ['poster', 'numbers', 'template']
const count = 11
type Props = { step: Step; enabled: Step[]; onStep(s: Step): void }
export function StepDots({ step, enabled, onStep }: Props) {
  const active = steps.indexOf(step)
  return (
    <nav aria-label="Poster steps" className="relative grid grid-cols-3 items-start text-secondary">
      {steps.map((id, index) => (
        <Fragment key={id}>
          {index > 0 && (
            <span
              aria-hidden="true"
              className="ui-leg pointer-events-none absolute top-2 flex justify-evenly"
              data-filled={index <= active}
            >
              {Array.from({ length: count }, (_, i) => (
                <i
                  className="rounded-full"
                  key={i}
                  style={{ transitionDelay: `calc(var(--stagger-item) * ${index <= active ? i : count - i - 1})` }}
                />
              ))}
            </span>
          )}
          <button
            type="button"
            className="ui-control ui-step ui-label relative rounded-control before:rounded-full"
            data-filled={index <= active}
            aria-current={step === id ? 'step' : undefined}
            disabled={!enabled.includes(id)}
            onClick={() => onStep(id)}
          >
            <span>{id.charAt(0).toUpperCase() + id.slice(1)}</span>
          </button>
        </Fragment>
      ))}
    </nav>
  )
}
