import type { ComponentProps, KeyboardEvent } from 'react'
import type { Source } from '../state'

export function ChoiceGroup(props: ComponentProps<'div'>) {
  return <div {...props} role="radiogroup" />
}

function navigate(event: KeyboardEvent<HTMLButtonElement>) {
  const { key, currentTarget } = event
  const group = currentTarget.closest('[role="radiogroup"]')
  if (!group || event.altKey || event.ctrlKey || event.metaKey) return
  const items = Array.from(group.querySelectorAll<HTMLButtonElement>('button[role="radio"]:enabled')).filter(
    (item) => item.closest('[role="radiogroup"]') === group
  )
  const index = items.indexOf(currentTarget)
  const next: Record<string, number> = {
    ArrowRight: index + 1,
    ArrowDown: index + 1,
    ArrowLeft: index - 1,
    ArrowUp: index - 1,
    Home: 0,
    End: items.length - 1
  }
  const target = next[key]
  if (typeof target !== 'number') return
  event.preventDefault()
  const item = items[(target + items.length) % items.length]
  item?.focus()
  item?.click()
}

export function radioProps(selected: boolean, onSelect: () => void) {
  return {
    type: 'button',
    role: 'radio',
    'aria-checked': selected,
    tabIndex: selected ? 0 : -1,
    onKeyDown: navigate,
    onClick: onSelect
  } as const
}

type Props = { options: { id: Source; label: string }[]; value: Source; onChange(id: Source): void }
export function SourceTabs({ options, value, onChange }: Props) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.id === value)
  )
  return (
    <ChoiceGroup aria-label="Source" className="ui-tabs relative flex rounded-card bg-well p-1">
      {options.length > 0 && (
        <span
          aria-hidden="true"
          className="ui-pill absolute inset-y-1 rounded-control bg-surface"
          style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
        />
      )}
      {options.map(({ id, label }) => (
        <button
          key={id}
          {...radioProps(id === value, () => onChange(id))}
          className="ui-control ui-label relative flex-1 rounded-control text-secondary hover:text-primary aria-checked:text-primary"
        >
          {label}
        </button>
      ))}
    </ChoiceGroup>
  )
}
