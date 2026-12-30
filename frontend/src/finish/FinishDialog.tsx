import {
  Component,
  lazy,
  type PointerEvent,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react'
import { Button } from '../ui/index.ts'
import type { Box } from './CardScene.tsx'
import type { Hold } from './motion.ts'
import './finish.css'

const loadScene = () => import('./CardScene.tsx')
const CardScene = lazy(loadScene)
/** Call when the person is about to finish, so the card is ready when they click. */
export const warmFinish = () => void loadScene().catch(() => undefined)

class Fallback extends Component<{ still: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? this.props.still : this.props.children
  }
}

const hasWebGL = () => {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

function targetBox(ratio: number): Box {
  const small = innerWidth < 640
  const room = { width: innerWidth * (small ? 0.76 : 0.7), height: innerHeight - (small ? 210 : 190) }
  const width = Math.min(room.width, room.height * ratio)
  const height = width / ratio
  return { width, height, left: (innerWidth - width) / 2, top: Math.max(24, (innerHeight - 110 - height) / 2) }
}

type Props = {
  image: string
  ratio: number
  alt: string
  note: string
  from: Box | null
  onDownload: () => void
  onClose: () => void
}

export function FinishDialog({ image, ratio, alt, note, from, onDownload, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const save = useRef<HTMLButtonElement>(null)
  const [to, setTo] = useState(() => targetBox(ratio))
  const [flat] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL())
  const [leaving, setLeaving] = useState(false)
  const [phone] = useState(() => matchMedia('(pointer: coarse)').matches)
  const hold = useRef<Hold>({ x: 0, y: 0, dragging: false, spinX: 0, spinY: 0, flicked: false, leaving: false })
  const last = useRef({ x: 0, y: 0, moved: 0 })
  const landing = useRef(0)
  const nothing = useCallback(() => undefined, [])

  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    save.current?.focus({ preventScroll: true })
    const fit = () => setTo(targetBox(ratio))
    addEventListener('resize', fit)
    return () => {
      removeEventListener('resize', fit)
      node?.close()
    }
  }, [ratio])

  // A late timer must not reopen Download for a poster that has changed since.
  useEffect(() => () => clearTimeout(landing.current), [])

  const leave = () => {
    if (leaving) return
    setLeaving(true)
    hold.current.leaving = true
    // The card reports when it lands. This covers a tab that stopped drawing.
    landing.current = window.setTimeout(onClose, flat ? 180 : 900)
  }

  const move = (event: PointerEvent) => {
    const held = hold.current
    if (held.dragging) {
      held.spinX += (event.clientX - last.current.x) * 0.011
      held.spinY += (event.clientY - last.current.y) * 0.006
      last.current.moved += Math.abs(event.clientX - last.current.x) + Math.abs(event.clientY - last.current.y)
      last.current.x = event.clientX
      last.current.y = event.clientY
    } else if (event.pointerType === 'mouse') {
      held.x = (event.clientX / innerWidth) * 2 - 1
      held.y = 1 - (event.clientY / innerHeight) * 2
    }
  }
  const onCard = (event: PointerEvent) =>
    Math.abs(event.clientX - to.left - to.width / 2) < to.width / 2 &&
    Math.abs(event.clientY - to.top - to.height / 2) < to.height / 2

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (!onCard(event)) return leave()
    if (flat) return
    event.currentTarget.setPointerCapture(event.pointerId)
    hold.current.dragging = true
    last.current = { x: event.clientX, y: event.clientY, moved: 0 }
  }
  const up = () => (hold.current.dragging = false)

  const still = <img src={image} alt="" className="finish-still" style={to} />
  return (
    <dialog
      ref={dialog}
      aria-label="Your Poster Is Ready"
      data-leaving={leaving || undefined}
      className="finish-dialog"
      onKeyDown={(event) => {
        // Keep Tab in the dialog. Browsers let it reach their own toolbar.
        if (event.key !== 'Tab') return
        const buttons = [...event.currentTarget.querySelectorAll('button')]
        const next = buttons.indexOf(document.activeElement as HTMLButtonElement) + (event.shiftKey ? -1 : 1)
        event.preventDefault()
        buttons.at(next % buttons.length)?.focus()
      }}
      onCancel={(event) => {
        event.preventDefault()
        leave()
      }}
    >
      <div className="finish-air" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <span role="img" aria-label={alt} />
        {flat ? (
          still
        ) : (
          <Fallback still={still}>
            <Suspense fallback={null}>
              <CardScene image={image} from={from ?? to} to={to} hold={hold} onLeft={onClose} onReady={nothing} />
            </Suspense>
          </Fallback>
        )}
      </div>
      <div className="finish-actions">
        <div className="flex justify-center gap-3">
          <Button ref={save} variant="primary" icon="download" onClick={onDownload}>
            {phone ? 'Save Image' : 'Download PNG'}
          </Button>
          <Button variant="secondary" onClick={leave}>
            Close
          </Button>
        </div>
        <p>{phone && !flat ? 'Drag to turn the card' : note}</p>
      </div>
    </dialog>
  )
}
