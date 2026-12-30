import type { ReactNode } from 'react'
import { useId } from 'react'
import { Icon } from './Icon'
import { radioProps } from './SourceTabs'

type Props = {
  name: string
  shape: 'portrait' | 'landscape'
  selected: boolean
  lockedReason?: string
  onSelect(): void
  children: ReactNode
}
export function TemplateThumb({ name, shape, selected, lockedReason, onSelect, children }: Props) {
  const id = useId()
  return (
    <button
      {...radioProps(selected, onSelect)}
      disabled={!!lockedReason}
      title={lockedReason}
      aria-label={name}
      aria-describedby={lockedReason ? id : undefined}
      className="ui-control ui-thumb ui-small flex flex-col items-center gap-2 rounded-control text-on-stage-muted"
    >
      <span
        aria-hidden="true"
        className={`ui-art relative block overflow-hidden rounded-control ${shape === 'portrait' ? 'w-24 aspect-[4/5]' : 'w-37.5 aspect-video'}`}
      >
        {children}
      </span>
      <span className="inline-flex items-center gap-1">
        {lockedReason && <Icon name="lock" />}
        {name}
      </span>
      {lockedReason && (
        <span id={id} className="sr-only">
          {lockedReason}
        </span>
      )}
    </button>
  )
}
