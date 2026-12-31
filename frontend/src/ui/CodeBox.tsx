import { useEffect, useId, useState } from 'react'
import { Button } from './Button'

function Prompt({ text }: { text: string }) {
  const [previous, setPrevious] = useState(text)
  const [words, setWords] = useState<number[]>([])
  const tokens = text.split(/(\s+)/)
  if (previous !== text) {
    const old = previous.split(/(\s+)/)
    let end = tokens.length
    let tail = old.length
    while (end && tail && tokens[end - 1] === old[tail - 1]) {
      end--
      tail--
    }
    setWords(tokens.flatMap((word, i) => (i < end && word !== old[i] && word.trim() ? [i] : [])))
    setPrevious(text)
  }
  return tokens.map((word, i) =>
    words.includes(i) ? (
      <span className="ui-word" key={i + word}>
        {word}
      </span>
    ) : (
      word
    )
  )
}

type Props = { kind: 'prompt' | 'command'; title: string; text: string; onCopied?(): void }
export function CodeBox({ kind, title, text, onCopied }: Props) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="ui-code ui-small relative overflow-hidden rounded-card bg-code px-4 py-3 text-code-text"
      data-kind={kind}
    >
      <CopyHeader key={text} id={id} kind={kind} title={title} text={text} onCopied={onCopied} />
      <pre
        tabIndex={0}
        aria-labelledby={id}
        role="region"
        className="whitespace-pre-wrap wrap-anywhere font-mono leading-[1.6]"
      >
        <code>{kind === 'prompt' ? <Prompt text={text} /> : text}</code>
      </pre>
    </section>
  )
}

function CopyHeader({ kind, title, text, onCopied, id }: Props & { id: string }) {
  const [status, setStatus] = useState<'idle' | 'busy' | 'copied' | 'error'>('idle')
  const copied = status === 'copied'
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(
      () => setStatus('idle'),
      Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--duration-develop')) * 2
    )
    return () => clearTimeout(timer)
  }, [copied])
  async function copy() {
    setStatus('busy')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      setStatus('error')
      return
    }
    setStatus('copied')
    onCopied?.()
  }
  return (
    <>
      <header data-copied={copied} className="mb-2 flex items-center justify-between gap-2">
        <span id={id} className="text-code-muted">
          {title}
        </span>
        <Button
          variant="quiet"
          className="shrink-0"
          icon={copied ? 'check' : 'copy'}
          busy={status === 'busy'}
          onClick={copy}
        >
          <span aria-live="polite">{copied ? 'Copied' : kind === 'prompt' ? 'Copy Prompt' : 'Copy'}</span>
        </Button>
      </header>
      {status === 'error' && <p role="alert">Copy failed. Select the text and copy it manually.</p>}
    </>
  )
}
