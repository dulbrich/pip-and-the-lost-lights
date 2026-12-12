export const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const axis = (n) => (Math.abs(n) <= 0.16 ? 0 : (Math.sign(n) * (Math.abs(n) - 0.16)) / 0.84)
export function readPads(sources) {
  const state = {
    x: 0,
    z: 0,
    turn: 0,
    lift: 0,
    jump: false,
    use: false,
    center: false,
    pause: false,
  }
  for (const { gamepad: g, handedness } of sources) {
    if (!g) continue
    const down = (i) => !!g.buttons[i]?.pressed
    const a = g.axes,
      u = axis(a[2] ?? a[0] ?? 0),
      v = axis(a[3] ?? a[1] ?? 0)
    if (handedness === 'left') {
      state.x = u
      state.z = v
      state.center = down(4)
      state.pause = down(5)
      state.use ||= down(0)
    } else {
      state.turn = u
      state.lift = -v || 0
      state.jump = down(4) || down(0)
      state.use ||= down(5)
    }
  }
  return state
}
export function rotateInput(x, z, angle) {
  return {
    x: Math.cos(angle) * x + Math.sin(angle) * z,
    z: Math.cos(angle) * z - Math.sin(angle) * x,
  }
}
export function inputDevice(canvas, onPause, onCamera, isPlaying) {
  const held = new Set()
  let joystick = { x: 0, z: 0 },
    jump = false,
    use = false,
    drag = null,
    stickId = null
  const stick = document.querySelector('#stick'),
    knob = stick.firstElementChild
  function clear() {
    held.clear()
    joystick = { x: 0, z: 0 }
    knob.style.transform = ''
    stickId = drag = null
    jump = use = false
  }
  window.addEventListener('blur', clear)
  window.addEventListener('keydown', (e) => {
    if (!isPlaying()) return
    if (
      ![
        'KeyW',
        'KeyS',
        'KeyA',
        'KeyD',
        'KeyE',
        'Space',
        'Escape',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code)
    )
      return
    e.preventDefault()
    if (e.repeat) return
    held.add(e.code)
    if (e.code === 'Escape') onPause()
    if (e.code === 'Space') jump = true
    if (e.code === 'KeyE') use = true
  })
  window.addEventListener('keyup', (e) => held.delete(e.code))
  canvas.addEventListener('pointerdown', (e) => {
    if (drag) return
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    onCamera((e.clientX - drag.x) * 0.009, (e.clientY - drag.y) * 0.004, 0)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  canvas.addEventListener('lostpointercapture', () => (drag = null))
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      onCamera(0, 0, -e.deltaY * 0.0007)
    },
    { passive: false },
  )
  function aim(e) {
    if (stickId !== e.pointerId) return
    const box = stick.getBoundingClientRect()
    let x = (e.clientX - box.left - box.width / 2) / 32,
      z = (e.clientY - box.top - box.height / 2) / 32
    const d = Math.max(1, Math.hypot(x, z))
    x /= d
    z /= d
    knob.style.transform = 'translate(' + x * 30 + 'px,' + z * 30 + 'px)'
    joystick = { x: axis(x), z: axis(z) }
  }
  stick.addEventListener('pointerdown', (e) => {
    stickId = e.pointerId
    stick.setPointerCapture(stickId)
    aim(e)
  })
  stick.addEventListener('pointermove', aim)
  stick.addEventListener('lostpointercapture', () => {
    stickId = null
    joystick = { x: 0, z: 0 }
    knob.style.transform = ''
  })
  document.querySelector('#jump').onpointerdown = (e) => {
    e.preventDefault()
    jump = true
  }
  document.querySelector('#use').onpointerdown = (e) => {
    e.preventDefault()
    use = true
  }
  document.querySelector('#useNow').onclick = () => {
    use = true
  }
  const pressed = (a, b) => +(held.has(a) || held.has(b))
  return {
    clear,
    read() {
      const x = joystick.x + pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
      const z = joystick.z + pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
      const result = { x, z, jump, use }
      jump = use = false
      return result
    },
  }
}
