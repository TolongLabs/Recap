// The hero: the painting as ascii.rest dots, with a swell rolling through it. On the crest each
// dot grows until it meets its neighbours, so the painting itself shows. Behind it, dots re-form.
// The swell is smooth, so it is worked out at the corners of a coarse grid and blended in between.
const COLUMNS = 72
const ROWS = 48
const VERTEX = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
out float crest;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// 0 in the trough, 1 on the crest. Two uneven swells keep it from looking like a wipe.
float swell(vec2 p) {
  vec2 q = p / max(900.0, max(size.x, size.y) * 0.72);
  float bend = (noise(q * 2.4 + time * 0.05) - 0.5) * 0.55 + sin(q.y * 5.0 + time * 0.35) * 0.05;
  float main = 0.5 + 0.5 * cos(6.2832 * (q.x + q.y * 0.38 + bend - time / 9.0));
  float chop = 0.5 + 0.5 * cos(6.2832 * (q.x * 1.7 - q.y * 0.6 + bend - time / 6.5));
  // No threshold: the fade runs the whole way from crest to trough, so there is no edge to see.
  return pow(clamp((main * 0.88 + chop * 0.12) * 1.06, 0.0, 1.0), 1.7);
}
void main() {
  int corner = gl_VertexID % 6;
  int square = gl_VertexID / 6;
  vec2 at = vec2(square % ${COLUMNS}, square / ${COLUMNS});
  at += vec2(corner == 1 || corner == 2 || corner == 4, corner == 2 || corner == 4 || corner == 5);
  at /= vec2(${COLUMNS}, ${ROWS});
  crest = swell(at * size);
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec2 size, artSize, range;
uniform float cell;
in float crest;
out vec4 color;
const vec3 ground = vec3(7.0, 38.0, 43.0) / 255.0;
const float bayer[16] = float[](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);

// Cover the window, and keep the bottom of the painting in view.
vec2 place(vec2 p) {
  float scale = max(size.x / artSize.x, size.y / artSize.y);
  vec2 shown = size / (artSize * scale);
  return vec2(0.5 + (p.x / size.x - 0.5) * shown.x, 1.0 - (1.0 - p.y / size.y) * shown.y);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 id = floor(p / cell), middle = (id + 0.5) * cell;
  float lod = log2(cell * artSize.x / size.x);
  vec3 tone = textureLod(art, place(middle), max(lod, 0.0)).rgb;
  float light = clamp((dot(tone, vec3(0.3, 0.59, 0.11)) - range.x) / (range.y - range.x), 0.0, 1.0);
  ivec2 b = ivec2(id) & 3;
  float level = floor(clamp(pow(light, 0.85) * 3.0 + 0.12 + (bayer[b.y * 4 + b.x] / 16.0 - 0.47) * 0.95, 0.0, 3.49) + 0.5);
  float rest = level * 0.147;
  // 0.76 of a cell reaches past its corners, so a crest has no gaps.
  float radius = mix(rest, 0.76, crest) * cell;
  vec2 lift = vec2(0.0, -0.12 * cell) * sin(crest * 3.1416);
  float ink = 1.0 - smoothstep(radius - 0.6, radius + 0.6, distance(p, middle + lift));
  if (radius < 0.3) ink = 0.0;
  vec3 painting = textureLod(art, place(p), 0.0).rgb;
  vec3 dotted = min(tone * 1.15, 1.0);
  vec3 lit = mix(dotted, painting, smoothstep(0.0, 1.0, crest));
  color = vec4(mix(ground, lit, mix(ink, 1.0, smoothstep(0.6, 1.0, crest))), 1.0);
}`

// The moment that shows a crest over the peak: the first paint, and the whole hero with reduced motion.
export const STILL = 7

// Drawing more pixels than this costs time and shows no difference between dots this size.
const SHARPNESS = [1.5, 1, 0.75]
const PIXELS = 3_200_000

const cellFor = (width: number) => (width < 640 ? 4.5 : width > 2200 ? 6.5 : 5)

function lightRange(image: HTMLImageElement): [number, number] {
  const canvas = new OffscreenCanvas(96, 96)
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(image, 0, 0, 96, 96)
  const { data } = context.getImageData(0, 0, 96, 96)
  const light: number[] = []
  for (let i = 0; i < data.length; i += 4)
    light.push((data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11) / 255)
  light.sort((a, b) => a - b)
  return [light[Math.floor(light.length * 0.01)]!, light[Math.floor(light.length * 0.99)]!]
}

export type Field = { run(on: boolean): void; stop(): void }

/** Draws on the canvas until stopped. Returns null without WebGL2. */
export function startField(canvas: HTMLCanvasElement, image: HTMLImageElement, still: boolean): Field | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT]
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('hero field:', gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const [size, cell, time] = [at('size'), at('cell'), at('time')]
  gl.uniform2f(at('artSize'), image.naturalWidth, image.naturalHeight)
  gl.uniform2f(at('range'), ...lightRange(image))

  let ratio = 1
  let sharpness = 0
  let running = true
  let slow = 0
  let frame = 0
  let seconds = STILL
  let last = 0

  const draw = () => {
    gl.uniform1f(time, seconds)
    gl.drawArrays(gl.TRIANGLES, 0, COLUMNS * ROWS * 6)
  }
  const tick = (now: number) => {
    const step = Math.min((now - last) / 1000, 0.05)
    // Under about 45 frames a second for a while, draw fewer pixels.
    slow = Math.max(0, slow + (now - last > 22 ? 1 : -1))
    if (slow > 24 && sharpness < SHARPNESS.length - 1) {
      sharpness++
      slow = 0
      resize()
    }
    last = now
    seconds += step
    draw()
    frame = requestAnimationFrame(tick)
  }
  const resize = () => {
    const area = canvas.clientWidth * canvas.clientHeight
    if (!area) return
    ratio = Math.min(devicePixelRatio, SHARPNESS[sharpness]!, Math.sqrt(PIXELS / area))
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(size, canvas.width, canvas.height)
    gl.uniform1f(cell, cellFor(canvas.clientWidth) * ratio)
    draw()
  }
  const play = () => {
    cancelAnimationFrame(frame)
    if (still || !running || document.hidden) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  play()
  document.addEventListener('visibilitychange', play)
  return {
    run(on) {
      if (running === on) return
      running = on
      play()
    },
    stop() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', play)
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
    }
  }
}
