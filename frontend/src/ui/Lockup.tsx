type Props = { tone: 'ink' | 'light'; onClick?(): void }
export function Lockup({ tone, onClick }: Props) {
  const content = (
    <>
      <span className="ui-mark size-6 bg-current" aria-hidden="true" />
      <span className="text-xl tracking-tight">Re:26</span>
      <span className="mx-2 opacity-75">×</span>
      <img src="/tolonglabs.webp" alt="" width="24" height="24" className="mr-1 size-6 rounded-full" />
      TolongLabs
    </>
  )
  const style = `ui-label inline-flex min-h-11 items-center gap-1 ${tone === 'ink' ? 'text-primary' : 'text-on-stage'}`
  return onClick ? (
    <button type="button" onClick={onClick} className={`ui-control rounded-control ${style}`}>
      {content}
    </button>
  ) : (
    <span className={style}>{content}</span>
  )
}
