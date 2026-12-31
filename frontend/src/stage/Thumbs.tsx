import { TEMPLATES } from '@recap/core'
import type { Action, State } from '../state'
import { ChoiceGroup } from '../ui/SourceTabs'
import { TemplateThumb } from '../ui/TemplateThumb'
import type { Art } from './drawPoster'
import { lockReason } from './locks'

type Props = {
  state: State
  selected?: string
  urls?: ReadonlyMap<string, Art>
  send: (action: Action) => void
}

export function Thumbs({ state, selected, urls, send }: Props) {
  const { poster, recap } = state
  return (
    <ChoiceGroup aria-label="Poster templates" className="stage-thumbs">
      {TEMPLATES.filter((t) => t.poster === poster).map(({ id, name }) => {
        const reason = lockReason(id, recap)
        const url = urls?.get(id)?.small
        return (
          <TemplateThumb
            key={id}
            name={name}
            shape={poster === 'one-last-run' ? 'portrait' : 'landscape'}
            selected={selected === id}
            lockedReason={reason ?? undefined}
            onSelect={() => send({ type: 'template', id })}
          >
            {url && <img src={url} alt="" />}
          </TemplateThumb>
        )
      })}
    </ChoiceGroup>
  )
}
