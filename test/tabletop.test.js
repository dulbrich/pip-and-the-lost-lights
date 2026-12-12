import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Scene } from 'three'
import { Tabletop } from '../src/tabletop.js'

function setup() {
  // A tiny canvas stand-in is sufficient for pose and button tests.
  const renderer = {
    shadowMap: {},
    xr: {
      setReferenceSpaceType() {},
      setFramebufferScaleFactor() {},
      setFoveation() {},
      setSession: async () => {},
      getReferenceSpace: () => ({}),
    },
  }
  const before = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({}) }) }
  let table
  try {
    table = new Tabletop(renderer, new Scene())
  } finally {
    if (before === undefined) delete globalThis.document
    else globalThis.document = before
  }
  const world = {
    anchor: new Group(),
    board: new Group(),
    sky: { visible: true },
    setSize(f) {
      this.anchor.scale.setScalar(f)
    },
  }
  const buttons = [],
    axes = [0, 0, 0, 0]
  const pose = {
    transform: { position: { x: 0, y: 1.7, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } },
  }
  const frame = {
    getViewerPose: () => pose,
    session: {
      inputSources: [
        { handedness: 'left', gamepad: { buttons, axes: [0, 0, 0, 0] } },
        { handedness: 'right', gamepad: { buttons: [], axes } },
      ],
    },
  }
  return { table, world, pose, frame, buttons, axes, read: () => table.read(frame, world, 1 / 72) }
}
test('passthrough stays anchored during head motion and recenters with X', async () => {
  const { table, world, pose, read, buttons } = setup()
  await table.enter({}, true)
  read()
  assert.equal(world.sky.visible, false)
  const anchor = world.anchor.position.clone()
  assert.ok(Math.abs(anchor.y - 1.08) < 1e-6)
  assert.ok(Math.abs(anchor.z + 1.01) < 1e-6)
  pose.transform.position.x = 0.4
  pose.transform.orientation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }
  const raw = read()
  assert.ok(world.anchor.position.equals(anchor))
  assert.ok(Math.abs(raw.angle - Math.PI / 2) < 1e-6)
  buttons[4] = { pressed: true }
  read()
  assert.ok(Math.abs(world.anchor.position.x + 0.61) < 1e-6)
  assert.ok(Math.abs(world.anchor.position.z) < 1e-6)
  table.leave()
  assert.equal(table.panel.visible, false)
})
test('VR shows surroundings, handles lost poses, and pauses once per press', async () => {
  const { table, world, frame, buttons, axes, read } = setup()
  await table.enter({}, false)
  assert.equal(table.read({ ...frame, getViewerPose: () => null }, world, 1 / 72), null)
  read()
  assert.equal(world.sky.visible, true)
  axes[2] = 1
  read()
  assert.ok(world.board.rotation.y > 0)
  const yaw = world.board.rotation.y
  buttons[5] = { pressed: true }
  read()
  read()
  assert.equal(table.paused, true)
  assert.equal(world.board.rotation.y, yaw)
  buttons[5].pressed = false
  read()
  buttons[5].pressed = true
  read()
  assert.equal(table.paused, false)
})
