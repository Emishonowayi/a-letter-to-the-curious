import * as T from 'three'
const $ = (id) => document.getElementById(id),
  hit = $('hit'),
  left = $('left')
const W = 494.477,
  pi = Math.PI,
  { sin, cos } = Math,
  clamp = (x) => Math.max(0, Math.min(1, x))
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const options = [
  ['Tilt', 0, 18, 15],
  ['Inertia', 1, 25, 14],
  ['Wax thickness', 2, 18, 8],
  ['Gloss', 0, 100, 54],
  ['Paper curl', 0, 15, 5],
  ['Fold speed', 40, 200, 100],
  ['Shadows', 0, 100, 55],
  ['Light angle', 0, 360, 132],
  ['Print quality (×)', 3, 6, 6],
]
const settings = options.map((o) => o[3])
let inside = false,
  bottom = false,
  progress = 0,
  direction = 0,
  pressure = 0,
  dirty = true
let mx = 0,
  my = 0,
  tx = 0,
  ty = 0
const rustle = new Audio('assets/rustle.mp3')
rustle.preload = 'auto'
rustle.preservesPitch = true
let clickContext
function playSealClick() {
  try {
    clickContext ??= new (window.AudioContext || window.webkitAudioContext)()
    const ctx = clickContext
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    const buf = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 0.105),
      ctx.sampleRate,
    )
    const samples = buf.getChannelData(0)
    let n = 0
    for (let i = 0; i < samples.length; i++) {
      const t = i / samples.length
      n = n * 0.78 + (Math.random() - 0.5) * 0.44
      samples[i] =
        n *
        0.83 *
        (Math.exp(-t * 24) + 0.45 * Math.exp(-Math.abs(t - 0.24) * 66))
    }
    const source = ctx.createBufferSource()
    source.buffer = buf
    source.connect(ctx.destination)
    source.start()
  } catch {
    /* The recording can still play without Web Audio. */
  }
}
const advance = $('advance')
function showTiming() {
  const ms = advance.valueAsNumber
  const text = ms ? ms + ' ms earlier' : 'Original'
  $('offset').textContent = text
  advance.setAttribute('aria-valuetext', text)
}
function limitTiming() {
  advance.max = Math.min(
    450,
    5 *
      Math.floor(
        460 / (5 * Math.min(2, Math.max(0.6, (0.88 * settings[5]) / 100))),
      ),
  )
  showTiming()
}
advance.oninput = showTiming
showTiming()
$('original').onclick = () => playPaper(true, 0)
$('preview').onclick = () => playPaper(true)
function playPaper(opening, earlier = advance.valueAsNumber) {
  rustle.pause()
  if (!$('sound').checked) return
  if (opening && !inside) playSealClick()
  // Both gestures use the original recording, skipping part of its quiet lead-in.

  const tempo = opening ? 0.88 : 1.08
  rustle.playbackRate = Math.min(2, Math.max(0.6, (tempo * settings[5]) / 100))
  // Convert the timing shift to recording time without cutting the first strong rustle.
  rustle.currentTime = opening
    ? 0.06 + (earlier * rustle.playbackRate) / 1000
    : 0.16
  rustle.play().catch(() => {}) // A blocked player should never interrupt the fold.
}
function updateSound() {
  $('timing').hidden = !$('sound').checked
  if (!$('sound').checked) rustle.pause()
}
$('sound').onchange = updateSound
updateSound()
function controls() {
  for (const [id, value] of [
    ['modes', inside],
    ['edges', bottom],
  ])
    Array.from($(id).children).forEach((b, i) => {
      b.setAttribute('aria-pressed', i === +value)
      b.onclick = () => {
        if (id === 'modes') inside = !!i
        else bottom = !!i
        reset()
        saveSettings()
      }
    })
  $('attachment').hidden = inside
  syncVisibility()
}
const unfoldRate = () => settings[5] / 208
function syncVisibility() {
  const reading = progress === 1 && !direction
  const remaining = (1 - progress) / unfoldRate()
  const reveal = reading || (direction === 1 && !reduced && remaining <= 0.55)
  for (const link of [left, $('portfolio')]) {
    link.hidden = !reveal
    link.inert = !reading
  }
  document.querySelector('article').hidden = !reading
  hit.hidden = false
  hit.setAttribute('aria-expanded', String(reading))
  hit.setAttribute('aria-label', reading ? 'Fold letter' : 'Unfold letter')
  const returning = direction === -1 && progress < 0.24 && !reduced
  $('hint').classList.toggle(
    'visible',
    returning || (!direction && progress === 0),
  )
  hit.disabled = !!direction
}
function reset() {
  rustle.pause()
  pressure = progress = direction = 0
  dirty = true
  controls()
}
const storageKey = 'curious-letter.settings.v1'
const rotation = $('rotation')
const inputs = options.map(([label, min, max, v], i) => {
  const row = document.createElement('label')
  row.innerHTML =
    label +
    '<output aria-hidden="true"></output><input type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    v +
    '">'
  const input = row.lastChild
  input.setAttribute('aria-label', label)
  input.oninput = () => {
    settings[i] = input.valueAsNumber
    input.previousSibling.textContent = settings[i]
    if (i === 5) limitTiming()
    dirty = true
  }
  $('ranges').append(row)
  return input
})
function updateRotation() {
  $('degrees').textContent = rotation.value + '°'
  rotation.setAttribute('aria-valuetext', rotation.value + ' degrees')
  dirty = true
}
rotation.oninput = updateRotation
function applySettings(data = {}) {
  inside = data.inside === true
  bottom = data.bottom === true
  $('sound').checked = data.sound !== false
  inputs.forEach((el, i) => {
    const value = data.ranges?.[options[i][0]]
    el.value = Number.isFinite(value) ? value : options[i][3]
    el.oninput()
  })
  rotation.value = Number.isFinite(data.rotation)
    ? data.rotation
    : rotation.defaultValue
  advance.value = Number.isFinite(data.advance)
    ? data.advance
    : advance.defaultValue
  updateRotation()
  showTiming()
  updateSound()
  reset()
}
function saveSettings() {
  const data = {
    inside,
    bottom,
    sound: $('sound').checked,
    rotation: rotation.valueAsNumber,
    advance: advance.valueAsNumber,
    ranges: Object.fromEntries(
      options.map(([label], i) => [label, settings[i]]),
    ),
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
    $('saved').textContent = 'Saved in this browser'
  } catch {
    $('saved').textContent = 'Storage unavailable. Changes last until reload.'
  }
}
let initial = {}
try {
  initial = JSON.parse(localStorage.getItem(storageKey)) || {}
} catch {}
applySettings(initial)
hit.hidden = true
$('panel').addEventListener('input', saveSettings)
$('reset').onclick = () => {
  applySettings()
  saveSettings()
}
function panel(open) {
  $('panel').hidden = !open
  $('tools').setAttribute('aria-expanded', open)
  ;(open ? $('close') : $('tools')).focus()
}
$('tools').onclick = () => panel($('panel').hidden)
$('close').onclick = () => panel(false)
window.onkeydown = (e) => {
  if (e.key === 'Escape') panel(false)
}
hit.onclick = () => {
  if (direction) return
  const opening = progress === 0
  direction = opening ? 1 : -1
  pressure = 0
  syncVisibility()
  playPaper(opening)
}
window.onpointermove = (e) => {
  if (!reduced && e.pointerType !== 'touch') {
    mx = (2 * e.clientX) / innerWidth - 1
    my = (2 * e.clientY) / innerHeight - 1
  }
}
document.onpointerleave = () => {
  mx = my = 0
}
// Use only previously granted motion access. Unsupported checks leave tilt off.
async function enablePassiveTilt() {
  if (
    reduced ||
    !matchMedia('(pointer: coarse)').matches ||
    !isSecureContext ||
    !window.DeviceOrientationEvent ||
    !navigator.permissions?.query
  )
    return
  try {
    const grants = await Promise.all(
      ['accelerometer', 'gyroscope'].map((name) =>
        navigator.permissions.query({ name }),
      ),
    )
    const allowed = () => grants.every((g) => g.state === 'granted')
    if (!allowed()) return
    let zero
    const clear = () => {
      zero = null
      mx = my = 0
    }
    function orient({ beta, gamma }) {
      if (document.hidden || !Number.isFinite(beta) || !Number.isFinite(gamma))
        return
      zero ??= { beta, gamma }
      const rad = ((screen.orientation?.angle || 0) * pi) / 180
      const x = (gamma - zero.gamma) / 28,
        y = (beta - zero.beta) / 28
      mx = Math.tanh(x * cos(rad) + y * sin(rad)) * 0.72
      my = Math.tanh(y * cos(rad) - x * sin(rad)) * 0.72
    }
    for (const g of grants)
      g.onchange = () => {
        if (!allowed()) {
          window.removeEventListener('deviceorientation', orient)
          clear()
        }
      }
    screen.orientation?.addEventListener('change', clear)
    document.addEventListener('visibilitychange', clear)
    window.addEventListener('deviceorientation', orient)
  } catch {
    /* Permission checks are optional. Never request access. */
  }
}
enablePassiveTilt()
function surface(w, h, scale = 3) {
  const c = document.createElement('canvas')
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  let ctx = c.getContext('2d')
  ctx.scale(c.width / w, c.height / h)
  return ctx
}
function texture(c) {
  const t = new T.CanvasTexture(c.canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
function draw(ctx, image, x, y, w, h, angle) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((angle * pi) / 180)
  ctx.drawImage(image, -w / 2, -h / 2, w, h)
  ctx.restore()
}
function stationery(paper, reverse, gate, density) {
  const c = surface(W, 700, density)
  c.fillStyle = '#f6f0e2'
  c.fillRect(0, 0, W, 700)
  c.globalCompositeOperation = 'multiply'
  c.globalAlpha = reverse ? 0.32 : 0.2
  const cuts = gate ? [0, 175, 525, 700] : [0, 253, 508, 700]
  const src = [4.4, 224, 445, 612]
  for (let i = 0; i < 3; i++)
    c.drawImage(
      paper,
      7,
      src[i],
      430,
      src[i + 1] - src[i],
      0,
      cuts[i],
      W,
      cuts[i + 1] - cuts[i],
    )
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
  let seed = 35
  const pixels = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
  for (let j = 0; j < pixels.data.length; j += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    let g = (seed / 4294967296 - 0.5) * 21
    for (let k = 0; k < 3; k++) pixels.data[j + k] += g
  }
  c.putImageData(pixels, 0, 0)
  c.strokeStyle = '#b6a27c88'
  c.lineWidth = 1.2
  c.strokeRect(0, 0, W, 700)
  if (reverse) {
    let grad = c.createLinearGradient(0, 0, 0, 12)
    grad.addColorStop(0, '#6e4a243b')
    grad.addColorStop(0.25, '#75563116')
    grad.addColorStop(1, '#75563100')
    c.fillStyle = grad
    c.fillRect(0, 0, W, 12)
    c.fillStyle = '#896d4990'
    c.fillRect(0, 0, W, 0.9)
    if (gate) {
      c.save()
      c.translate(0, 700)
      c.scale(1, -1)
      c.fillStyle = grad
      c.fillRect(0, 0, W, 12)
      c.restore()
    }
  } else {
    c.save()
    c.translate(W / 2, 266)
    c.rotate(-pi / 60)
    c.translate(-191, -216)
    c.fillStyle = '#282621'
    c.font = '56px Moon'
    c.letterSpacing = '-1.4px'
    c.save()
    c.translate(0, 55)
    c.rotate(-pi / 90)
    c.fillText('A Letter to the Curious', 0, 0)
    c.restore()
    c.font = '17px Caveat'
    c.fillStyle = '#423e37'
    c.letterSpacing = '-0.085px'
    let y = 92
    for (const p of document.querySelectorAll('article p')) {
      let line = ''
      for (const word of p.textContent.split(' ')) {
        const next = line ? line + ' ' + word : word
        if (c.measureText(next).width > 383) {
          c.fillText(line, 0, y)
          y += 25.5
          line = word
        } else line = next
      }
      c.fillText(line, 0, y)
      y += 37.71
    }
    c.restore()
    c.fillStyle = '#282621'
    c.font = '20px Caveat'
    c.fillText('Emisho.V', 56, 614)
    c.font = '16px Caveat'
    c.fillText('Designer & Curious Human', 56, 637)
  }
  return texture(c)
}
// Sample the silhouette and colour of the original stamp to shape the raised rim.
function sealModel(wax, emblem) {
  const c = surface(160, 160, 4)
  draw(c, wax, 80, 80, 143.682, 143.682, 154.28)
  draw(c, emblem, 81.28, 80.34, 33.487, 44.117, -21.32)
  const data = c.getImageData(0, 0, 640, 640).data
  const map = texture(c),
    seal = new T.Group(),
    geo = new T.PlaneGeometry(160, 160, 160, 160)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      r = Math.hypot(x, y),
      j = 4 * ((320 - 4 * y) * 640 + 320 + 4 * x)
    const raised = Math.exp(-(((r - 50) / 5) ** 2))
    pos.setZ(
      i,
      (0.68 +
        0.43 * raised +
        (0.12 * (data[j + 1] || 0)) / 255 +
        (0.13 * (data[j] || 0)) / 255) *
        clamp((data[j + 3] || 0) / 120),
    )
  }
  geo.computeVertexNormals()
  const mat = new T.MeshPhongMaterial({
    map,
    alphaTest: 0.38,
    side: T.DoubleSide,
    shininess: 52,
  })
  const top = new T.Mesh(geo, mat)
  top.castShadow = true
  seal.add(top)
  const wall = new T.MeshBasicMaterial({
    map,
    alphaTest: 0.45,
    side: T.DoubleSide,
    color: 0xd48c78,
  })
  const slice = new T.PlaneGeometry(160, 160)
  for (let i = 0; i < 12; i++) {
    const layer = new T.Mesh(slice, wall)
    layer.position.z = i * 0.067
    seal.add(layer)
  }
  return { seal, mat }
}
async function start() {
  const [paper, wax, E, flower] = await Promise.all(
    [
      'assets/paper.png',
      'assets/wax.png',
      'assets/E.svg',
      'assets/flower.png',
    ].map(async (src) => {
      const im = new Image()
      im.src = src
      await im.decode()
      return im
    }),
  )
  await Promise.all([
    document.fonts.load('56px Moon'),
    document.fonts.load('17px Caveat'),
  ])
  const renderer = new T.WebGLRenderer({
    canvas: document.querySelector('canvas'),
    alpha: true,
    antialias: true,
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 10, 4000),
    letter = new T.Group()
  scene.add(letter)
  cam.position.z = 1700
  const light = new T.DirectionalLight(0xffffff, 1.15),
    ambient = new T.AmbientLight(0xffffff, 2.2)
  light.castShadow = true
  light.shadow.mapSize.set(1536, 1536)
  Object.assign(light.shadow.camera, {
    left: -520,
    right: 520,
    top: 520,
    bottom: -520,
    near: 30,
    far: 2400,
  })
  light.shadow.normalBias = 0.65
  light.shadow.bias = -0.00018
  scene.add(light, ambient)

  // Soft contact shadow follows the projected length of the sheet.
  const shadowCanvas = surface(620, 830, 1)
  shadowCanvas.filter = 'blur(13px)'
  shadowCanvas.fillRect(63, 65, 494, 700)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(620, 830),
    new T.MeshBasicMaterial({
      map: texture(shadowCanvas),
      transparent: true,
      depthWrite: false,
      color: 0x51341a,
    }),
  )
  letter.add(shadow)
  // Keep only the current sheet in GPU memory. The blank reverse needs less detail.
  const maxDensity = Math.min(
    6,
    renderer.capabilities.maxTextureSize / 700,
    Math.sqrt(16000000 / (W * 700)),
  )
  let sheetKey = ''
  function prepareSheet() {
    const density = Math.min(settings[8], maxDensity)
    const key = inside + ':' + density
    if (key === sheetKey) return
    for (const material of [front, back]) {
      const old = material.map
      if (old) {
        old.dispose()
        old.image.width = old.image.height = 1
      }
      material.map = stationery(
        paper,
        material === back,
        !inside,
        material === front ? density : 2.5,
      )
    }
    sheetKey = key
  }
  const front = new T.MeshLambertMaterial(),
    back = new T.MeshLambertMaterial({ side: T.BackSide })
  const parts = [0, 1, 2].map(() => {
    const geometry = new T.PlaneGeometry(W, 1, 36, 72)
    for (const m of [front, back]) {
      const sheet = new T.Mesh(geometry, m)
      sheet.castShadow = sheet.receiveShadow = true
      sheet.frustumCulled = false
      letter.add(sheet)
    }
    return geometry
  })
  const { seal, mat } = sealModel(wax, E)
  letter.add(seal)
  const petals = surface(196, 196)
  draw(petals, flower, 98, 98, 171.2, 171.2, 5.78)
  const bloom = new T.Mesh(
    new T.PlaneGeometry(196, 196),
    new T.MeshLambertMaterial({
      map: texture(petals),
      alphaTest: 0.19,
      side: T.DoubleSide,
    }),
  )
  bloom.castShadow = true
  letter.add(bloom)
  let scale,
    zoom = 1,
    viewportChanged = true
  const viewport = window.visualViewport,
    canvas = renderer.domElement
  const gl = renderer.getContext(),
    maxEdge = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)
  // Crop the camera to the visible part of the layout. Pinching then spends
  // the same pixel budget on a smaller area, including while panning.
  function resize() {
    viewportChanged = false
    zoom = Math.max(1, viewport?.scale || 1)
    const w = viewport?.width || innerWidth,
      h = viewport?.height || innerHeight
    const x = viewport?.offsetLeft || 0,
      y = viewport?.offsetTop || 0
    scale = Math.min(
      (innerWidth * 0.9) / W,
      (innerHeight * (innerWidth <= 850 ? 0.77 : 0.86)) / 700,
      1.48,
    )
    const ratio = Math.min(
      devicePixelRatio * zoom,
      maxEdge / w,
      maxEdge / h,
      Math.sqrt(9500000 / (w * h)),
    )
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio)
    if (canvas.width !== width || canvas.height !== height)
      renderer.setSize(width, height, false)
    Object.assign(canvas.style, {
      left: x + 'px',
      top: y + 'px',
      width: w + 'px',
      height: h + 'px',
    })
    cam.fov = (360 / pi) * Math.atan(innerHeight / scale / 3400)
    cam.setViewOffset(innerWidth, innerHeight, x, y, w, h)
    dirty = true
  }
  const invalidateViewport = () => {
    viewportChanged = true
  }
  window.addEventListener('resize', invalidateViewport)
  viewport?.addEventListener('resize', invalidateViewport)
  viewport?.addEventListener('scroll', invalidateViewport)
  function render() {
    const [tilt, , thickness, gloss, curl, , shade, angle] = settings
    const rad = (angle * pi) / 180,
      dx = cos(rad),
      dy = sin(rad)
    light.position.set(dx * 620, dy * 620, 960)
    const strength = shade / 100
    light.intensity = 0.35 + strength * 1.48
    ambient.intensity = pi - light.intensity * 0.84
    const p = progress,
      first = ease(p / 0.66),
      second = ease((p - 0.34) / 0.66)
    const upper = bottom && !inside ? second : first,
      lower = bottom && !inside ? first : second
    const a = inside ? 253 : 175,
      b = inside ? 508 : 525
    const offset =
      (a + b - 700) * 0.5 * (1 - first) + (inside ? 0 : bottom ? 6 : -6) * first
    const lift = inside ? thickness * 1.2 + 4 : 3.9
    const stack = [lift + (inside ? 4 : 0), 0, lift]
    const angles = [pi * (1 - upper), 0, -pi * (1 - lower)]
    const hinges = [a, 350, b],
      ys = [0, a, b, 700]
    const tension =
      pressure * pressure +
      (!inside && direction === 1 ? 1 - ease(p / 0.09) : 0)
    const tracking = 1 / (zoom * zoom)
    const follow =
      (tracking * (1 - 0.68 * tension) * (1 - 0.75 * sin(pi * p)) * tilt * pi) /
      180
    const angleZ = rotation.valueAsNumber + 0.12 * tx * tracking
    letter.rotation.set(-ty * follow * 0.77, tx * follow, (pi / 180) * angleZ)
    hit.style.setProperty('--angle', -angleZ + 'deg')
    letter.position.y = offset
    const s = 1 + 0.06 * (1 - first) - 0.009 * tension - 0.06 * sin(pi * p) ** 2
    letter.scale.setScalar(s)
    hit.style.width = W * s * scale + 'px'
    hit.style.height = (p === 1 ? 700 : b - a) * s * scale + 'px'
    shadow.scale.y =
      (b -
        a +
        a * Math.max(0, cos(angles[0])) +
        (700 - b) * Math.max(0, cos(angles[2]))) /
      700
    shadow.position.set(-dx * 8, -8 - dy * 5 - (a + b - 700) * 0.5, -25)
    shadow.position.y +=
      (a * Math.max(0, cos(angles[0])) -
        (700 - b) * Math.max(0, cos(angles[2]))) /
      2
    shadow.material.opacity = 0.32 * strength
    prepareSheet()
    // Integrate the bend along each flap. The free edge trails the hinge during motion.
    function point(k, y, x) {
      const h = hinges[k],
        d = h - y,
        t = angles[k],
        u = Math.abs(d) / (k === 0 ? a : 700 - b)
      const lag = sin(t) * curl * 0.025 * u
      const angle = t + lag,
        half = t + lag * 0.5
      const closed = (1 - cos(t)) * 0.5
      const z = stack[k] * closed * ease(u * 13) + d * sin(half)
      const bow = curl * 0.17 * (x / 247) ** 2
      const indent =
        3.7 * tension * Math.exp(-((x / 125) ** 2)) * ease((u - 0.26) / 0.74)
      return [350 - h + d * cos(half), z + bow - (k === 1 ? 0 : indent), angle]
    }
    parts.forEach((geo, k) => {
      const { position, uv } = geo.attributes
      for (let j = 0; j <= 72; j++) {
        const y = ys[k] + ((ys[k + 1] - ys[k]) * j) / 72
        for (let i = 0; i <= 36; i++) {
          const v = j * 37 + i,
            x = W * (i / 36 - 0.5),
            [yy, z] = point(k, y, x)
          position.setXYZ(v, x, yy, z)
          uv.setY(v, 1 - y / 700)
        }
      }
      position.needsUpdate = uv.needsUpdate = true
      geo.computeVertexNormals()
    })
    const [fy, fz, fa] = point(2, 606, 145)
    bloom.visible = !inside && lower > 0.055
    bloom.position.set(145, fy - sin(fa) * 1.7, fz + cos(fa) * 1.7)
    bloom.rotation.x = fa
    const k = inside || bottom ? 2 : 0
    const [y, z, t] = point(
      k,
      inside ? 601 : bottom ? 700 : 0,
      inside ? 151 : 0,
    )
    const peel = inside
      ? 0
      : (tension * 0.12 + 0.18 * sin(pi * ease(p / 0.17))) * (bottom ? 1 : -1)
    const r = inside ? t : t + (bottom ? pi : -pi)
    const height = inside ? 1.9 : 1.1 + Math.abs(peel) * 44
    const inset = inside ? 0 : (bottom ? -1 : 1) * 16
    seal.position.set(
      inside ? 151 : 0,
      y - sin(r) * height + cos(r) * inset,
      z + cos(r) * height + sin(r) * inset,
    )
    seal.rotation.x = r + peel
    seal.scale.z = thickness * (1 - 0.055 * tension)
    mat.specular.setScalar(gloss * 0.00165)
    mat.shininess = 14 + gloss * 0.7
    renderer.render(scene, cam)
  }
  let last = performance.now()
  function animate(now) {
    if (viewportChanged) resize()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const f = 1 - Math.exp((-dt * 110) / settings[1])
    if (Math.abs(mx - tx) + Math.abs(my - ty) > 0.001) {
      tx += (mx - tx) * f
      ty += (my - ty) * f
      dirty = true
    }
    if (direction) {
      progress = clamp(
        progress +
          dt *
            direction *
            (reduced ? 30 : direction > 0 ? unfoldRate() : settings[5] / 152),
      )
      dirty = true
      if (progress === 1 || progress === 0) {
        direction = 0
        controls()
      } else syncVisibility()
    }
    if (dirty) {
      render()
      dirty = false
    }
    requestAnimationFrame(animate)
  }
  $('status').hidden = true
  controls()
  requestAnimationFrame(animate)
}
start().catch((err) => {
  console.error(err)
  $('status').textContent =
    'Please open this letter in a browser with WebGL enabled.'
})
