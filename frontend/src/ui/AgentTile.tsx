import { radioProps } from './SourceTabs'

type Props = { name: string; mark: string; selected: boolean; onSelect(): void }
export function AgentTile({ name, mark, selected, onSelect }: Props) {
  const src = mark.startsWith('/agents/') ? mark : `/agents/${mark.replace(/\.svg$/, '')}.svg`
  return (
    <button
      {...radioProps(selected, onSelect)}
      title={name}
      aria-label={name}
      className="ui-control ui-choice ui-agent grid size-14 place-items-center rounded-control bg-well"
    >
      <span aria-hidden="true" className="ui-agent-mark size-6" style={{ maskImage: `url(${src})` }} />
    </button>
  )
}
