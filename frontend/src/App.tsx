import { HeroField } from './hero/HeroField.tsx'

// The shell the build starts from. The drawer and dashboard are in .claude/specs/recap-site.md.
export function App() {
  return (
    <main className="relative isolate grid h-svh content-start gap-4 overflow-hidden bg-stage p-6 text-on-stage sm:p-10">
      <HeroField />
      <h1 className="text-[clamp(2.75rem,7.2vw,6.5rem)] leading-none font-medium tracking-[-0.055em]">
        Your 2026, On One Poster
      </h1>
      <p>See what you and your coding agents did this year.</p>
    </main>
  )
}
