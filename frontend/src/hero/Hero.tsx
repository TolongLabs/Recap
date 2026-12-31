import { Icon, Lockup } from '../ui/index.ts'
import { HeroField } from './HeroField.tsx'

type Props = { hidden: boolean; moving: boolean; onOpen: () => void }

export function Hero({ hidden, moving, onOpen }: Props) {
  return (
    <section
      inert={hidden}
      aria-label="Welcome"
      className="drawer-hero fixed inset-0 isolate z-20 overflow-hidden bg-stage p-6 text-on-stage sm:px-8 sm:pb-10"
    >
      <HeroField running={!hidden || moving} />
      <div className="absolute inset-x-0 top-0 -z-10 h-[max(62%,24rem)] bg-linear-to-b from-stage/85 via-stage/65 via-65% to-transparent" />
      <Lockup tone="light" />
      <h1 className="mt-[clamp(1.5rem,6svh,4rem)] text-[clamp(2.75rem,min(7.2vw,15svh),6.5rem)] leading-none font-medium tracking-[-0.055em] text-balance">
        Your 2026, On One Poster
      </h1>
      <p className="mt-4">See what you and your coding agents did this year.</p>
      <button
        type="button"
        onClick={onOpen}
        className="mt-6 h-12 cursor-pointer rounded-control bg-code-text px-6 font-medium text-code transition duration-(--duration-quick) hover:bg-on-stage focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-mark active:scale-[0.97]"
      >
        Make My Poster
      </button>
      <button type="button" aria-label="Scroll Down" onClick={onOpen} className="hero-arrow">
        <Icon name="down" />
      </button>
    </section>
  )
}
