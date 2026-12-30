import { useId, useState } from 'react'
import { Icon } from './Icon'
import { Ramp, observeActivity } from './Ramp'

const states = {
  idle: ['file', 'Drop recap.json here', 'or choose the file'],
  drag: ['upload', 'Let go to open it', 'It stays in this tab'],
  reading: ['file', 'Reading your year', ''],
  error: ['warning', 'That file has no recap in it', 'Choose the recap.json the command saved']
} as const
type Props = { state: keyof typeof states; message?: string; onFile(f: File): void }
export function DropZone({ state, message, onFile }: Props) {
  const id = useId()
  const [drag, setDrag] = useState(false)
  const reading = state === 'reading'
  const mode = drag && !reading ? 'drag' : state
  const [icon, title, hint] = states[mode]
  function accept(file?: File) {
    setDrag(false)
    if (file && !reading) onFile(file)
  }
  return (
    <label
      ref={mode === 'drag' ? observeActivity : undefined}
      htmlFor={id}
      data-state={mode}
      className="ui-drop relative flex min-h-39 cursor-pointer flex-col items-center justify-center gap-2 rounded-card bg-well p-4 text-center text-primary"
      onDragOver={(event) => {
        event.preventDefault()
        setDrag(true)
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDrag(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        accept(event.dataTransfer.files[0])
      }}
    >
      <input
        id={id}
        type="file"
        accept=".json,application/json"
        disabled={reading}
        aria-busy={reading}
        aria-invalid={mode === 'error'}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        onChange={(event) => {
          accept(event.currentTarget.files?.[0])
          event.currentTarget.value = ''
        }}
      />
      <Icon key={mode} name={icon} />
      <span
        className="text-[22px] leading-[1.25] font-medium tracking-[-0.03em]"
        role={mode === 'error' ? 'alert' : 'status'}
      >
        {message && mode !== 'drag' ? message : title}
      </span>
      {reading ? <Ramp /> : <span className="ui-small text-secondary">{hint}</span>}
    </label>
  )
}
