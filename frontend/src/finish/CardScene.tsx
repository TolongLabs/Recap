import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  type Group,
  type InstancedMesh,
  type Mesh,
  Object3D,
  type PerspectiveCamera,
  RepeatWrapping,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader
} from 'three'
import { burst, fall, type Hold, moveCard, newBody, type Piece } from './motion.ts'

export type Box = { left: number; top: number; width: number; height: number }

const THICK = 9
const FIELD = 30
const CONFETTI = 4.2

function cardShape(width: number, height: number, radius: number): Shape {
  const [x, y] = [-width / 2, -height / 2]
  const shape = new Shape()
  shape.moveTo(x + radius, y)
  shape.lineTo(x + width - radius, y).quadraticCurveTo(x + width, y, x + width, y + radius)
  shape.lineTo(x + width, y + height - radius).quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  shape.lineTo(x + radius, y + height).quadraticCurveTo(x, y + height, x, y + height - radius)
  shape.lineTo(x, y + radius).quadraticCurveTo(x, y, x + radius, y)
  return shape
}

function faceGeometry(shape: Shape, width: number, height: number): ShapeGeometry {
  const face = new ShapeGeometry(shape, 12)
  const { position, uv } = face.attributes
  for (let i = 0; i < position!.count; i++)
    uv!.setXY(i, position!.getX(i) / width + 0.5, position!.getY(i) / height + 0.5)
  return face
}

function backTexture(): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const pen = canvas.getContext('2d')!
  pen.fillStyle = '#08262b'
  pen.fillRect(0, 0, 96, 96)
  for (const [x, y, r] of [
    [24, 24, 5],
    [72, 24, 9],
    [24, 72, 9],
    [72, 72, 14]
  ] as const) {
    pen.fillStyle = r === 14 ? '#1c4343' : '#12302f'
    pen.beginPath()
    pen.arc(x, y, r, 0, Math.PI * 2)
    pen.fill()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(14, 14)
  return texture
}

function posterTexture(image: string, sharp: number, onReady: () => void): Texture {
  const texture = new TextureLoader().load(image, onReady)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = Math.min(8, sharp)
  return texture
}

const sheen = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { shift: { value: 0 } },
    vertexShader:
      'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; uniform float shift;
      void main() {
        float line = at.x + at.y * 0.45 - shift;
        float band = exp(-line * line * 42.0) * 0.3 + exp(-pow(line - 0.24, 2.0) * 300.0) * 0.14;
        gl_FragColor = vec4(1.0, 0.98, 0.93, band);
      }`
  })

type SceneProps = { image: string; from: Box; to: Box; hold: RefObject<Hold>; onLeft: () => void; onReady: () => void }

function Card({ image, from, to, hold, onLeft, onReady }: SceneProps) {
  const group = useRef<Group>(null)
  const { size, gl } = useThree()
  const shine = useRef<Mesh<ShapeGeometry, ShaderMaterial>>(null)
  const { width, height } = to

  const parts = useMemo(() => {
    const shape = cardShape(width, height, 14)
    const side = new ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false, curveSegments: 12 })
    side.translate(0, 0, -THICK / 2)
    return { side, face: faceGeometry(shape, width, height), back: backTexture(), shine: sheen() }
  }, [width, height])
  const poster = useMemo(() => posterTexture(image, gl.capabilities.getMaxAnisotropy(), onReady), [image, gl, onReady])

  useEffect(
    () => () => {
      parts.side.dispose()
      parts.face.dispose()
      parts.back.dispose()
      parts.shine.dispose()
    },
    [parts]
  )
  useEffect(() => () => poster.dispose(), [poster])

  const place = (box: Box) => ({
    x: box.left + box.width / 2 - size.width / 2,
    y: size.height / 2 - box.top - box.height / 2,
    scale: box.width / width
  })
  const begin = place(from)
  const end = place(to)
  const body = useRef(newBody(begin))

  useFrame((_, delta) => {
    if (!group.current || !shine.current || !hold.current || !poster.image) return
    const card = body.current
    const landed = moveCard(card, hold.current, begin, end, delta)
    group.current.position.set(card.x.value, card.y.value, 0)
    group.current.rotation.set(card.turnX.value, card.turnY.value, 0)
    group.current.scale.setScalar(card.scale.value)
    shine.current.material.uniforms.shift!.value = 0.72 + Math.sin(card.turnY.value) * 2.3 - card.turnX.value * 1.2
    if (landed) onLeft()
  })

  return (
    <group ref={group} scale={begin.scale} position={[begin.x, begin.y, 0]}>
      <mesh geometry={parts.side}>
        <meshBasicMaterial color="#cfd6cf" toneMapped={false} />
      </mesh>
      <mesh geometry={parts.face} position-z={THICK / 2 + 0.4}>
        <meshBasicMaterial map={poster} toneMapped={false} />
      </mesh>
      <mesh ref={shine} geometry={parts.face} material={parts.shine} position-z={THICK / 2 + 0.9} />
      <mesh geometry={parts.face} position-z={-THICK / 2 - 0.4} rotation-y={Math.PI}>
        <meshBasicMaterial map={parts.back} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Confetti({ count, ready }: { count: number; ready: RefObject<boolean> }) {
  const { size } = useThree()
  const dots = useRef<InstancedMesh>(null)
  const paper = useRef<InstancedMesh>(null)
  const pieces = useRef<Piece[] | null>(null)
  const clock = useRef(0)
  const dummy = useMemo(() => new Object3D(), [])
  const half = Math.ceil(count / 2)

  useLayoutEffect(() => {
    for (const mesh of [dots.current, paper.current]) if (mesh) mesh.visible = false
  }, [])

  useFrame((_, delta) => {
    if (!ready.current || !dots.current || !paper.current || clock.current > CONFETTI + 0.32) return
    const dt = Math.min(delta, 0.05)
    clock.current += dt
    if (clock.current < 0.32) return
    if (!pieces.current) {
      pieces.current = burst(count, size.height)
      pieces.current.forEach((piece, i) => {
        const mesh = piece.round ? dots.current! : paper.current!
        mesh.setColorAt(Math.floor(i / 2), new Color(piece.color))
      })
      for (const mesh of [dots.current, paper.current]) {
        mesh.visible = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    }
    const fade = Math.min(1, Math.max(0, (CONFETTI + 0.32 - clock.current) / 0.5))
    pieces.current.forEach((piece, i) => {
      fall(piece, size.height, clock.current, dt)
      dummy.position.set(...piece.at)
      dummy.rotation.set(...piece.turn)
      dummy.scale.setScalar(piece.size * fade)
      dummy.updateMatrix()
      const mesh = piece.round ? dots.current! : paper.current!
      mesh.setMatrixAt(Math.floor(i / 2), dummy.matrix)
    })
    for (const mesh of [dots.current, paper.current]) {
      mesh.instanceMatrix.needsUpdate = true
      if (fade === 0) mesh.visible = false
    }
  })

  return (
    <>
      <instancedMesh ref={dots} args={[undefined, undefined, half]} frustumCulled={false}>
        <circleGeometry args={[0.6, 14]} />
        <meshBasicMaterial side={2} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={paper} args={[undefined, undefined, half]} frustumCulled={false}>
        <planeGeometry args={[0.7, 1.7]} />
        <meshBasicMaterial side={2} toneMapped={false} />
      </instancedMesh>
    </>
  )
}

/** One unit is one pixel at the card's depth, so page rectangles map straight into the scene. */
function PixelCamera() {
  const get = useThree((state) => state.get)
  const size = useThree((state) => state.size)
  useLayoutEffect(() => {
    const view = get().camera as PerspectiveCamera
    const distance = size.height / 2 / Math.tan((FIELD * Math.PI) / 360)
    view.fov = FIELD
    view.near = 10
    view.far = distance * 3
    view.position.set(0, 0, distance)
    view.updateProjectionMatrix()
  }, [get, size])
  return null
}

export default function CardScene(props: SceneProps) {
  const ready = useRef(false)
  const { onReady } = props
  const start = useMemo(
    () => () => {
      ready.current = true
      onReady()
    },
    [onReady]
  )
  return (
    <Canvas flat dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }} style={{ position: 'absolute', inset: 0 }}>
      <PixelCamera />
      <Confetti count={innerWidth < 640 ? 130 : 300} ready={ready} />
      <Card {...props} onReady={start} />
    </Canvas>
  )
}
