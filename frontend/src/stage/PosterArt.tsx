import { useState } from 'react'

type Props = { url?: string; alt: string; side: 'left' | 'right' | 'bottom' }

export function PosterArt({ url, alt, side }: Props) {
  const [frame, setFrame] = useState<{ current?: string; previous?: string }>({ current: url })
  if (url && frame.current !== url) setFrame({ current: url, previous: frame.current })

  if (!frame.current) return null
  return (
    <div className="stage-art" data-side={side}>
      {frame.previous && <img key={frame.previous} src={frame.previous} className="stage-out" alt="" />}
      <img
        key={frame.current}
        src={frame.current}
        alt={alt}
        className={frame.previous ? 'stage-in' : undefined}
        onAnimationEnd={() => setFrame({ current: frame.current })}
      />
    </div>
  )
}
