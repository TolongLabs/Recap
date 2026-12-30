import type { PosterId } from '@recap/core'
import { radioProps } from './SourceTabs'

type Props = { poster: PosterId; title: string; note: string; image: string; selected: boolean; onSelect(): void }
export function PosterChoice({ poster, title, note, image, selected, onSelect }: Props) {
  return (
    <button
      {...radioProps(selected, onSelect)}
      data-poster={poster}
      className="ui-control ui-choice flex min-w-0 flex-col rounded-card bg-well p-2 text-left text-primary"
    >
      <span className="ui-preview relative block aspect-[8/5] w-full overflow-hidden rounded-control">
        <img className="size-full object-cover" src={image} alt="" />
      </span>
      <span className="ui-label mt-2 px-1">{title}</span>
      <span className="ui-small px-1 pb-1 text-secondary">{note}</span>
    </button>
  )
}
