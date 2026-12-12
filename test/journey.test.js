import test from 'node:test'
import assert from 'node:assert/strict'
import { start, step, open, prompt, actionLabel, reachable, worlds } from '../src/journey.js'
import { readPads, rotateInput } from '../src/input.js'

const dt = 1 / 120
function wait(s, seconds = 1) {
  for (let i = 0; i < Math.round(seconds / dt); i++) step(s, dt)
}
function ring(s) {
  assert.ok(actionLabel(s))
  step(s, dt, { use: true })
  wait(s, 0.75)
}
function go(s, id, walk = false) {
  const from = s.ground,
    before = s.falls,
    a = s.level.islands[from],
    b = s.level.islands[id]
  const distance = Math.hypot(a.x - b.x, a.z - b.z)
  let launched = walk
  for (let f = 0; f < 350 && !s.won; f++) {
    const dx = b.x - s.x,
      dz = b.z - s.z,
      left = Math.hypot(dx, dz)
    if (s.ground === id && left < 0.17) break
    const jump = !launched && distance - left >= a.r * 0.67
    if (jump) launched = true
    const factor = Math.max(left, 0.33)
    step(s, dt, { x: dx / factor, z: dz / factor, jump })
    if (s.falls !== before) break
  }
  wait(s, 0.24)
  const why = s.level.title + ' from ' + from + ' to ' + id
  assert.equal(s.falls, before, 'Fell in ' + why)
  assert.equal(s.ground, id, 'Did not land in ' + why)
}

test('finish Mossbell Brook by ringing the bell and walking across the bridge', () => {
  const s = start()
  go(s, 1)
  go(s, 2)
  go(s, 3)
  go(s, 2)
  assert.ok(!reachable(s, 4))
  ring(s)
  assert.ok(reachable(s, 4))
  go(s, 4, true)
  go(s, 5)
  go(s, 6)
  assert.equal(s.sun.size, 3)
  assert.ok(s.won)
})
test('finish Ambermill Reach by using both bridge positions', () => {
  const s = start(1)
  go(s, 1)
  go(s, 2)
  ring(s)
  assert.equal(reachable(s, 4), false)
  go(s, 3, true)
  go(s, 2, true)
  ring(s)
  assert.equal(reachable(s, 3), false)
  go(s, 4, true)
  go(s, 5)
  go(s, 6)
  assert.ok(s.won)
})
test('finish Snowdrop Hollow after a wrong note with no teleportation', () => {
  const s = start(2)
  go(s, 1)
  go(s, 2)
  ring(s)
  assert.equal(s.switch, 0)
  go(s, 1)
  go(s, 0)
  go(s, 5)
  go(s, 6)
  ring(s)
  assert.equal(s.switch, 1)
  go(s, 7)
  go(s, 4)
  assert.equal(s.sun.size, 3)
  assert.equal(open(s), false)
  ring(s)
  go(s, 3)
  go(s, 2)
  ring(s)
  assert.equal(open(s), true)
  go(s, 3)
  go(s, 8)
  assert.ok(s.won)
})
test('splash recovery keeps the firefly and returns to the last island', () => {
  const s = start()
  go(s, 1)
  for (let i = 0; i < 200 && !s.falls; i++) step(s, dt, { z: 1 })
  assert.equal(s.falls, 1)
  assert.equal(s.ground, 1)
  assert.equal(s.sun.size, 1)
  assert.equal(start().sun.size, 0)
})
test('diagonal movement and low frame rates allow a buffered jump', () => {
  const s = start()
  for (let i = 0; i < 6; i++) step(s, 1 / 60, { x: 1, z: 1 })
  assert.ok(Math.hypot(s.vx, s.vz) < 3.54)
  step(s, dt, { jump: true })
  wait(s, 0.61)
  step(s, dt, { jump: true })
  wait(s, 0.13)
  assert.ok(s.vy > 0)
})
test('Quest Touch axes and face buttons work independent of source order', () => {
  const pad = (handedness, axes, pressed) => ({
    handedness,
    gamepad: {
      axes: [0, 0, ...axes],
      buttons: Array.from({ length: 6 }, (_, i) => ({ pressed: pressed.includes(i) })),
    },
  })
  const input = readPads([pad('right', [1, 0.05], [4, 5]), pad('left', [0, -1], [4])])
  assert.deepEqual(input, {
    x: 0,
    z: -1,
    turn: 1,
    lift: 0,
    jump: true,
    use: true,
    center: true,
    pause: false,
  })
  const { x, z } = rotateInput(0, -1, -Math.PI / 2)
  assert.ok(Math.abs(x - 1) < 1e-8 && Math.abs(z) < 1e-8)
})
test('each board has one home, three fireflies, and starts locked', () => {
  for (const [i, level] of worlds.entries()) {
    const s = start(i)
    assert.ok(prompt(s))
    assert.equal(open(s), false)
    assert.equal(level.islands.filter((p) => p.home).length, 1)
    assert.deepEqual(
      level.islands.flatMap((p, id) => (p.light ? [id] : [])),
      level.lights,
    )
    assert.equal(level.lights.length, 3)
  }
})
