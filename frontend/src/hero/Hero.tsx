import { HeroField } from './HeroField.tsx'

const HANDLE = [3, 5, 7, 10, 7, 5, 3]

export function Hero({ hidden, onOpen }: { hidden: boolean; onOpen: () => void }) {
  return (
    <section
      inert={hidden}
      aria-label="Welcome"
      className="drawer-hero fixed inset-0 isolate z-20 overflow-hidden bg-stage p-6 text-on-stage sm:p-10"
    >
      {hidden ? null : <HeroField />}
      <div className="absolute inset-x-0 top-0 -z-10 h-[max(62%,24rem)] bg-linear-to-b from-stage/85 via-stage/65 via-65% to-transparent" />
      <p className="flex items-center gap-3 text-lg font-medium tracking-tight">
        Re:26 <span aria-hidden="true">×</span> TolongLabs
      </p>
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
      <div
        aria-hidden="true"
        className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-stage/80 px-5 py-3"
      >
        {HANDLE.map((size, i) => (
          <i
            key={i}
            className={`handle-dot rounded-full ${i === 3 ? 'bg-mark' : 'bg-on-stage'}`}
            style={{ width: size, height: size, ['--from-middle' as string]: Math.abs(i - 3) }}
          />
        ))}
      </div>
    </section>
  )
}
