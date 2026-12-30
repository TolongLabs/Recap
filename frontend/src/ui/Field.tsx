import { useId } from 'react'
type Props = {
  label: string
  value: string
  onChange(v: string): void
  edited?: boolean
  error?: string
  mono?: boolean
  hint?: string
  placeholder?: string
  inputMode?: 'text' | 'decimal' | 'numeric'
}
export function Field({ label, value, onChange, edited = false, error, mono, hint, placeholder, inputMode }: Props) {
  const id = useId()
  const message = error || hint
  return (
    <div className="ui-small min-w-0 text-secondary">
      <label htmlFor={id}>
        {label}
        {edited && <span className="sr-only"> (edited)</span>}
      </label>
      <div
        className="ui-field after:rounded-full relative mt-1 rounded-control bg-surface text-primary"
        data-edited={edited}
        data-error={!!error}
      >
        <input
          id={id}
          className={`ui-control w-full rounded-control px-3 pr-7 ${mono ? 'font-mono' : ''}`}
          inputMode={inputMode}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          aria-invalid={!!error}
          aria-describedby={message ? id + '-message' : undefined}
          onFocus={(event) => {
            const input = event.currentTarget
            const range = document.createElement('canvas').getContext('2d')
            if (!range) return
            range.font = getComputedStyle(input).font
            const width = range.measureText(value.slice(0, input.selectionStart ?? 0)).width
            input.parentElement?.style.setProperty(
              '--caret',
              `${Math.max(0, Math.min(input.clientWidth, width + 12 - input.scrollLeft))}px`
            )
          }}
        />
        {value && /\d/.test(value) && (
          <span
            key={value}
            aria-hidden="true"
            className={`ui-roll pointer-events-none absolute inset-0 items-center overflow-hidden rounded-control bg-surface pl-3 pr-7 ${mono ? 'font-mono' : ''}`}
          >
            <span className="truncate">{value}</span>
          </span>
        )}
      </div>
      {message && (
        <p id={id + '-message'} className={error ? 'mt-1 text-accent' : 'mt-1'}>
          {message}
        </p>
      )}
    </div>
  )
}
