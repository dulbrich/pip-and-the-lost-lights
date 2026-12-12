import * as T from 'three'
import { Craft, group, mesh, glow, shadow, random, TAU } from './craft.js'
import { floorAt } from './journey.js'

// Fine flyaway fibres break up the silhouette of the felt toy.
function fluff(parent, size, center, count) {
  const rng = random(count),
    vertices = []
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU,
      v = 2 * rng() - 1,
      r = Math.sqrt(1 - v * v)
    const n = [r * Math.cos(a), v, r * Math.sin(a)]
    const l = 0.004 + 0.013 * rng()
    for (let j = 0; j < 3; j++) vertices.push(center[j] + size[j] * n[j])
    for (let j = 0; j < 3; j++)
      vertices.push(center[j] + (size[j] + l) * n[j] + (rng() - 0.5) * 0.01)
  }
  const geo = new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute(vertices, 3),
  )
  parent.add(
    new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: 0xfff4d8,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    ),
  )
}

export function buildPip(parent, maps) {
  const root = group(parent),
    torso = group(root),
    head = group(torso, 0, 0.81, 0.046)
  const white = 0xfff5e2,
    pink = 0xff9b91,
    red = 0xdb291c,
    brown = 0x7d391b
  const body = new Craft(torso, maps),
    face = new Craft(head, maps)
  body.add('ball', white, 0, 0.39, 0, 0.284, 0.324, 0.244, 'fur')
  body.add('ball', white, 0, 0.27, -0.286, 0.139, 0.138, 0.14, 'fur')
  body.add('ball', red, 0, 0.571, 0, 0.345, 0.123, 0.307, 'fur')
  body.add('ball', 0xb61c15, 0, 0.515, 0.02, 0.318, 0.087, 0.289, 'fur', 0, 0, -0.13)
  body.add('ball', red, 0.28, 0.53, -0.13, 0.111, 0.115, 0.107, 'fur')
  body.add('ball', red, 0.37, 0.468, -0.25, 0.092, 0.076, 0.246, 'fur', -0.29, -0.36, 0)
  body.add('ball', 0xc9261b, 0.36, 0.55, -0.31, 0.11, 0.071, 0.26, 'fur', 0.17, -0.27, 0)
  body.add('box', brown, 0, 0.4, -0.238, 0.418, 0.35, 0.21, 'matte', 0.13)
  body.add('box', 0xb7622d, 0, 0.48, -0.35, 0.419, 0.16, 0.045, 'matte', 0.13)
  body.add('box', 0xffc95b, 0, 0.418, -0.383, 0.078, 0.067, 0.015, 'brass')
  body.add('ball', white, -0.29, 0.383, 0.116, 0.097, 0.114, 0.178, 'fur', 0.17, -0.08)
  body.add('ball', white, 0.251, 0.35, 0.119, 0.099, 0.15, 0.108, 'fur', -0.58, 0, 0.14)
  // A brass hurricane lantern carried by the left paw.
  body.add('ring', 0xb47732, -0.335, 0.38, 0.302, 0.084, 0.092, 0.075, 'brass')
  body.add('rod', 0xffea95, -0.335, 0.2, 0.302, 0.088, 0.192, 0.088, 'shine')
  body.add('bell', 0xc47d2e, -0.335, 0.308, 0.302, 0.123, 0.067, 0.123, 'brass')
  body.add('drum', 0xb17130, -0.335, 0.094, 0.302, 0.12, 0.046, 0.12, 'brass')
  for (const dir of [-1, 1])
    body.add('rod', 0x954321, -0.335 + dir * 0.09, 0.196, 0.302, 0.011, 0.192, 0.011, 'brass')
  glow(torso, maps, -0.335, 0.211, 0.37, 0.64, 0.63)
  face.add('ball', white, 0, 0, 0, 0.411, 0.354, 0.363, 'fur')
  fluff(head, [0.411, 0.354, 0.363], [0, 0, 0], 1700)
  const eyes = group(head),
    eyeKit = new Craft(eyes, maps),
    ears = [],
    feet = []
  for (const dir of [-1, 1]) {
    const ear = group(head, dir * 0.141, 0.234, -0.034),
      earKit = new Craft(ear, maps)
    earKit.add('ball', white, 0, 0.215, 0, 0.12, 0.316, 0.091, 'fur')
    earKit.add('ball', pink, 0, 0.229, 0.045, 0.079, 0.241, 0.054, 'fur')
    earKit.flush(false)
    ears.push(ear)
    const foot = group(root, dir * 0.13, 0.091, 0.085),
      paws = new Craft(foot, maps)
    paws.add('ball', white, 0, 0, 0, 0.114, 0.094, 0.164, 'fur')
    paws.flush(false)
    feet.push(foot)
    eyeKit.add('ball', 0x210f0c, dir * 0.165, 0, 0.323, 0.057, 0.065, 0.05, 'glass')
    eyeKit.add('bean', 0xffffff, dir * 0.165 - 0.013, 0.024, 0.366, 0.016, 0.016, 0.013, 'shine')
    eyeKit.add('bean', 0xf6dcc2, dir * 0.165 + 0.014, -0.02, 0.369, 0.008, 0.008, 0.006, 'shine')
    face.add(
      'ball',
      0xffb5a9,
      dir * 0.236,
      -0.071,
      0.277,
      0.061,
      0.034,
      0.02,
      'fur',
      0.21,
      dir * 0.64,
    )
    face.add('ball', 0xfff8e7, dir * 0.052, -0.059, 0.339, 0.083, 0.057, 0.046, 'fur')
    body.add('rod', brown, dir * 0.191, 0.4, 0.15, 0.024, 0.28, 0.015, 'matte', 0.18, 0, dir * 0.17)
  }
  eyes.position.y = 0.027
  eyeKit.flush(false)
  face.add('ball', 0x622724, 0, -0.113, 0.349, 0.054, 0.057, 0.018)
  face.add('bean', pink, 0, -0.137, 0.36, 0.031, 0.021, 0.015)
  face.add('bean', 0xe78275, 0, -0.032, 0.389, 0.04, 0.027, 0.019)
  body.flush(false)
  face.flush(false)
  const spot = shadow(parent, maps, 0, 0, 0, 1.14, 0.88)
  const indicator = mesh(
    parent,
    new T.RingGeometry(0.205, 0.236, 30),
    new T.MeshBasicMaterial({ color: 0xffe38d, side: T.DoubleSide }),
  )
  indicator.rotation.x = -Math.PI / 2
  return (s) => {
    const t = s.t,
      bouncing = s.ground === -1,
      speed = Math.min(1, Math.hypot(s.vx, s.vz) / 3.53)
    const wave = Math.sin(s.step) * speed
    root.position.set(s.x, s.y, s.z)
    root.rotation.y = s.won ? 0.22 : s.facing
    torso.position.y = s.won
      ? 0.19 * Math.abs(Math.sin(t * 4))
      : Math.sin(t * 3) * 0.013 + (bouncing ? 0.03 : Math.abs(wave) * 0.071)
    torso.rotation.x = speed * 0.105 + (bouncing ? -0.03 * s.vy : 0)
    torso.scale.y = 1 - s.hop * 0.14
    head.rotation.z = 0.054 * Math.sin(t * 2.2) + (s.won ? 0.12 : 0)
    head.rotation.x = -0.18 + Math.sin(t * 3) * 0.046
    eyes.scale.y = t % 3.9 < 0.116 && t > 0.2 ? 0.09 : 1
    for (let i = 0; i < 2; i++) {
      const dir = i * 2 - 1
      ears[i].rotation.z = dir * (i ? -0.79 : -0.21) + 0.067 * Math.sin(t * 3 + i) - wave * 0.085
      ears[i].rotation.x = -0.16 - 0.39 * speed + 0.06 * Math.sin(t * 4 + i)
      feet[i].position.z = 0.093 + dir * 0.114 * wave
      feet[i].position.y = 0.091 + Math.max(0, dir * wave) * 0.119 + torso.position.y * 0.5
    }
    const floor = floorAt(s, s.x, s.z, s.y + 0.09)
    const dist = s.y - Math.max(0, floor.y)
    spot.position.set(s.x, Math.max(0.008, floor.y + 0.025), s.z)
    spot.material.opacity = 0.9 / (1 + dist * 1.45)
    indicator.visible = bouncing && floor.id !== -1
    indicator.position.copy(spot.position)
    indicator.position.y += 0.006
  }
}
