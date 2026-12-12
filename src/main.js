import * as T from 'three'
import { decorate, icon } from './icons.js'
import { start, step, worlds, prompt, actionLabel } from './journey.js'
import { loadMaps } from './craft.js'
import { buildWorld, frameCamera } from './scene.js'
import { clamp, inputDevice, rotateInput } from './input.js'
import { Music } from './audio.js'
import { Tabletop } from './tabletop.js'

const $ = (id) => document.getElementById(id)
const canvas = $('game'),
  modal = $('modal')
const chapters = ['One', 'Two', 'Three']
let renderer, table, scene, camera, world, state, maps
let pitch = 0.609,
  zoom = 1,
  last = 0,
  frozen = false,
  busy = false
let completed = 0,
  selected = 0,
  muted = false,
  xrMode = ''
try {
  completed = clamp(parseInt(localStorage.getItem('pip.completed'), 10) || 0, 0, worlds.length)
  muted = localStorage.getItem('pip.mute') === 'true'
  selected = completed % worlds.length
} catch {
  /* Private sessions can still play. */
}
const music = new Music(!muted)
decorate()
const pads = inputDevice(
  canvas,
  pause,
  (turn, tilt, scale) => {
    if (!state || frozen || table.active) return
    world.board.rotation.y += turn
    renderer.shadowMap.needsUpdate = true
    pitch = clamp(pitch + tilt, 0.29, 1.16)
    zoom = clamp(zoom + scale, 0.76, 2)
    resize()
  },
  () => !!state && !frozen && !table.active,
)
const support = { vr: false, ar: false }
const detect = Promise.all(
  Object.keys(support).map(async (mode) => {
    try {
      support[mode] = !!(await navigator.xr?.isSessionSupported('immersive-' + mode))
    } catch {
      support[mode] = false
    }
  }),
)

function save() {
  try {
    localStorage.setItem('pip.completed', String(completed))
    localStorage.setItem('pip.mute', String(!music.enabled))
  } catch {
    /* Storage is optional. */
  }
}
function updateSound() {
  const label = music.enabled ? 'Mute sound' : 'Enable sound'
  $('sound').innerHTML = icon(music.enabled ? 'sound' : 'mute')
  $('sound').setAttribute('aria-label', label)
  $('sound').title = label
}
function titleLabel() {
  $('playLabel').textContent = selected > 0 ? 'Continue' : 'Play'
}
updateSound()
titleLabel()
$('sound').onclick = () => {
  music.enabled = !music.enabled
  music.start()
  music.bell(659)
  save()
  updateSound()
}
if (!document.fullscreenEnabled) $('full').hidden = true
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await $('app').requestFullscreen()
  } catch {
    $('full').hidden = true
  }
}
document.addEventListener('fullscreenchange', () => {
  const isFull = !!document.fullscreenElement
  $('full').innerHTML = icon(isFull ? 'exit' : 'full')
  $('full').setAttribute('aria-label', isFull ? 'Exit fullscreen' : 'Fullscreen')
  $('full').title = isFull ? 'Exit fullscreen' : 'Fullscreen'
})

function panel(eyebrow, heading, body, buttons = [], force = false) {
  pads.clear()
  frozen = true
  $('eyebrow').textContent = eyebrow
  $('heading').textContent = heading
  $('body').innerHTML = body
  $('close').hidden = force
  for (const [label, graphic, callback, primary] of buttons) {
    const btn = document.createElement('button')
    btn.className = 'pill' + (primary ? ' primary' : '')
    btn.innerHTML = icon(graphic) + label
    btn.onclick = callback
    $('body').append(btn)
  }
  if (!modal.open) modal.showModal()
  $('body').querySelector('button:enabled')?.focus()
}
function dismiss() {
  if (modal.open) modal.close()
  frozen = false
  last = 0
  pads.clear()
  document.activeElement?.blur()
}
function closePanel() {
  if (!$('close').hidden && !busy) dismiss()
}
$('close').onclick = closePanel
modal.oncancel = (e) => {
  e.preventDefault()
  closePanel()
}
modal.onclick = (e) => {
  const b = modal.getBoundingClientRect()
  if (
    e.target === modal &&
    (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
  )
    closePanel()
}
function guide() {
  panel(
    'Field guide',
    'How to play',
    `
    <p>Help Pip bring three fireflies home. Land near each light, solve the island puzzle, then hop to the round door. Falling returns you to your last island.</p>
    <dl>
      <dt>Move</dt><dd>WASD or arrows</dd>
      <dt>Jump</dt><dd>Space</dd>
      <dt>Ring a bell</dt><dd>E on its island</dd>
      <dt>Look around</dt><dd>Drag to turn, scroll to zoom</dd>
      <dt>Pause</dt><dd>Esc</dd>
    </dl>
    <p>On touchscreens, use the thumb pad and the jump and bell buttons. Drag the scene to rotate.</p>
    <p>On Quest, move with the left stick, jump with A and use B at a bell. Use the right stick to turn or lift the table, X to recenter and Y to pause.</p>`,
    [['Got it', 'tick', dismiss, true]],
  )
}
$('guide').onclick = guide
$('chapters').onclick = () => {
  panel('Choose a diorama', 'Chapters', '')
  worlds.forEach((level, i) => {
    const button = document.createElement('button')
    button.className = 'pill chapter'
    button.innerHTML =
      '<span>0' +
      (i + 1) +
      '</span><strong>' +
      level.title +
      '</strong>' +
      icon(i > completed ? 'lock' : i < completed ? 'tick' : 'play')
    button.disabled = i > completed
    button.onclick = () => {
      selected = i
      titleLabel()
      panel('Chapter ' + chapters[i], level.title, '<p>' + level.intro + '</p>', [
        ['Play', 'play', () => begin(i), true],
        ['VR / AR', 'vr', headset],
      ])
    }
    $('body').append(button)
  })
}
async function headset() {
  await detect
  const can = support.vr || support.ar,
    buttons = []
  if (support.vr) buttons.push(['Enter VR', 'vr', () => enter('vr'), true])
  if (support.ar) buttons.push(['Enter AR', 'ar', () => enter('ar'), !support.vr])
  if (!can)
    buttons.push([
      state ? 'Resume here' : 'Play here',
      'play',
      () => (state ? dismiss() : begin(selected)),
      true,
    ])
  panel(
    'Meta Quest 3',
    'VR & AR',
    can
      ? '<p>Choose VR for a woodland view or AR for a tabletop in your room. Look forward while the scene opens.</p><dl><dt>Left stick</dt><dd>Move Pip</dd><dt>A / B</dt><dd>Jump / use bell</dd><dt>Right stick</dt><dd>Turn or raise the table</dd><dt>X / Y</dt><dd>Recenter / pause</dd></dl>'
      : '<p>Open this game’s HTTPS address in the Meta Quest Browser and choose VR / AR. Use your Touch controllers to play.</p><p>This window doesn’t offer an immersive WebXR session.</p>',
    buttons,
  )
}
$('headset').onclick = headset
function pause() {
  if (!state || table.active || state.won || frozen) return
  panel('Chapter ' + chapters[state.index], 'Paused', '<p>' + state.level.title + '</p>', [
    ['Resume', 'play', dismiss, true],
    ['How to play', 'book', guide],
    ['VR / AR', 'vr', headset],
    ['Restart chapter', 'restart', () => begin(state.index)],
    ['Main menu', 'home', home],
  ])
}
$('pause').onclick = pause
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state && !table.active) pause()
  last = 0
})
function home() {
  dismiss()
  world?.dispose()
  world = state = null
  $('title').hidden = false
  $('hud').hidden = canvas.hidden = $('pause').hidden = true
  $('notice').hidden = true
  selected = completed % worlds.length
  titleLabel()
  renderer?.setAnimationLoop(null)
}
function victory() {
  const final = state.index === worlds.length - 1
  panel(
    final ? 'All nine fireflies are home' : 'Chapter ' + chapters[state.index] + ' complete',
    final ? 'Home at last' : 'Lantern lit!',
    '<p>' +
      (final
        ? 'Pip curls up by the fire as nine little lights dance outside the window.'
        : 'The lights have returned to ' +
          state.level.title +
          '. Next stop, ' +
          worlds[state.index + 1].title +
          '.') +
      '</p>',
    [
      [actionLabel(state), 'play', advance, true],
      ['Main menu', 'home', home],
    ],
    true,
  )
}
function resize() {
  if (!renderer || table.active) return
  renderer.setPixelRatio(Math.min(1.8, window.devicePixelRatio || 1))
  renderer.setSize(innerWidth, innerHeight, false)
  frameCamera(camera, innerWidth / innerHeight, zoom, pitch)
}
window.addEventListener('resize', resize)
let loading
function preload() {
  if (!loading)
    loading = loadMaps()
      .then((m) => (maps = m))
      .catch((error) => {
        loading = null
        throw error
      })
  return loading
}
preload().catch(() => {})
function engine() {
  if (renderer) return
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.setClearColor(0, 0)
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(31, 1, 0.015, 120)
  table = new Tabletop(renderer, scene)
  renderer.xr.addEventListener('sessionend', () => {
    table.leave()
    const returnHome = xrMode === 'home'
    xrMode = ''
    if (!world || returnHome) {
      home()
      return
    }
    world.anchor.position.set(0, 0, 0)
    world.anchor.rotation.set(0, 0, 0)
    world.setSize(1)
    world.sky.visible = true
    renderer.shadowMap.needsUpdate = true
    resize()
    last = 0
    if (state.won) victory()
    else pause()
  })
  resize()
}
function chapter(index) {
  world?.dispose()
  state = start(index)
  selected = index
  pitch = 0.609
  zoom = 1
  world = buildWorld(scene, maps, state)
  renderer.shadowMap.needsUpdate = true
  if (table.active) table.place = true
  else resize()
  $('place').textContent = state.level.title
  $('number').textContent = 'Chapter ' + chapters[index]
  $('lights').innerHTML = icon('star').repeat(3)
  $('lights').dataset.count = ''
  $('title').hidden = true
  $('notice').hidden = true
  canvas.hidden = $('hud').hidden = $('pause').hidden = false
  dismiss()
  music.bell([523, 587, 659][index])
  world.update(state)
  hud()
}
function fail(error, headset = false) {
  console.error(error)
  const msg = headset
    ? 'The headset session didn’t start. Check WebXR permissions and try again in the Quest Browser.'
    : 'Couldn’t load the diorama. Check your connection and make sure WebGL 2 is enabled, then try again.'
  panel(
    'Pip & the Lost Lights',
    'A little hiccup',
    '<p>' + msg + '</p>',
    [['Main menu', 'home', home, true]],
    true,
  )
}
async function begin(i) {
  if (busy) return
  busy = true
  try {
    music.start()
    $('playLabel').textContent = 'Loading…'
    engine()
    await preload()
    chapter(i)
    renderer.setAnimationLoop(loop)
  } catch (error) {
    fail(error)
  } finally {
    busy = false
    titleLabel()
  }
}
$('play').onclick = () => begin(selected)
async function enter(mode) {
  if (busy) return
  busy = true
  let session
  try {
    // requestSession must start inside the click's transient user activation.
    const request = navigator.xr.requestSession('immersive-' + mode, {
      optionalFeatures: ['local-floor'],
    })
    music.start()
    session = await request
    engine()
    await preload()
    if (!state) chapter(selected)
    dismiss()
    xrMode = mode
    renderer.setAnimationLoop(loop)
    await table.enter(session, mode === 'ar')
  } catch (error) {
    if (session) await session.end().catch(() => {})
    fail(error, true)
  } finally {
    busy = false
  }
}
function advance() {
  chapter((state.index + 1) % worlds.length)
}
function hud() {
  if (table.active) {
    table.info(state)
    return
  }
  if ($('lights').dataset.count !== String(state.sun.size)) {
    $('lights').dataset.count = state.sun.size
    $('lights').setAttribute('aria-label', state.sun.size + ' of 3 fireflies collected')
    ;[...$('lights').children].forEach((e, i) => e.classList.toggle('lit', i < state.sun.size))
  }
  const hint = prompt(state),
    action = actionLabel(state)
  if ($('hint').textContent !== hint) $('hint').textContent = hint
  const el = $('useNow')
  el.hidden = !action || state.won
  const label = (matchMedia('(pointer:coarse)').matches ? '' : 'E  ·  ') + action
  if (el.textContent !== label) el.textContent = label
}

let finishTime = 0
function loop(now, frame) {
  if (!state || frozen) return
  const dt = last ? clamp((now - last) / 1000, 0, 0.066) : 1 / 90
  last = now
  if (table.active && !frame) return
  const raw = table.active ? table.read(frame, world, dt) : pads.read()
  if (!raw) return
  if (table.paused) {
    if (raw.use) {
      xrMode = 'home'
      frame.session.end().catch(() => {
        table.paused = false
      })
    }
  } else if (state.won && state.t >= finishTime) {
    if (!table.active) {
      victory()
      return
    }
    if (raw.use || raw.jump) {
      advance()
      return
    }
  }
  if (!table.paused) {
    const input = { ...raw, ...rotateInput(raw.x, raw.z, raw.angle ?? -world.board.rotation.y) }
    state.events.length = 0
    const steps = Math.max(1, Math.ceil(dt * 90))
    for (let i = 0; i < steps; i++) {
      step(state, dt / steps, input)
      input.jump = input.use = false
    }
    for (const e of state.events) {
      music.play(e)
      if (e[0] === 'win') {
        completed = Math.max(completed, state.index + 1)
        finishTime = state.t + 1.08
        save()
      }
    }
    music.score(state)
    world.update(state)
  }
  hud()
  renderer.render(scene, camera)
}
