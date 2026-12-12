// Each island is an upright circular landing surface in tabletop coordinates.
// x runs to the right, z toward the viewer. Heights are measured above the pond.
const rock = (x, z, r, y, extra = {}) => ({ x, z, r, y, ...extra })
export const worlds = [
  {
    title: 'Mossbell Brook',
    sky: 0xffffff,
    sun: 0xffe3a4,
    water: 0x1b716b,
    islands: [
      rock(-4.35, 1.35, 1.52, 0.58),
      rock(-1.55, 2.77, 1.07, 0.78, { light: true }),
      rock(0.03, 0.32, 1.32, 1.03, { bell: 0 }),
      rock(-2.62, -1.93, 1.22, 1.39, { light: true }),
      rock(4.48, 0.91, 1.32, 1.22, { light: true }),
      rock(3.61, -1.61, 0.83, 1.48),
      rock(0.93, -2.93, 1.47, 1.74, { home: true }),
    ],
    bridges: [[2, 4]],
    lights: [1, 3, 4],
    intro: 'Ring the bell, catch three fireflies, then head home.',
  },
  {
    title: 'Ambermill Reach',
    sky: 0xffb57c,
    sun: 0xffc27c,
    water: 0x307777,
    islands: [
      rock(-4.58, 0.68, 1.32, 0.58),
      rock(-2.55, 2.88, 0.94, 0.84, { light: true }),
      rock(0, 1.77, 1.23, 1.12, { bell: 0 }),
      rock(4.54, 1.18, 1.22, 1.39, { light: true }),
      rock(0, -2.86, 1.24, 1.46, { light: true }),
      rock(-2.44, -1.58, 0.83, 1.71),
      rock(-4.45, -1.96, 1.25, 1.93, { home: true }),
    ],
    bridges: [
      [2, 3],
      [2, 4],
    ],
    lights: [1, 3, 4],
    intro: 'Turn the windmill at the bell to shift the bridge.',
  },
  {
    title: 'Snowdrop Hollow',
    sky: 0x8394d8,
    sun: 0xd5e2ff,
    water: 0x29466a,
    islands: [
      rock(0, 3.08, 1.3, 0.59),
      rock(-2.34, 1.85, 0.87, 0.76),
      rock(-4.59, 0.12, 1.29, 1.04, { bell: 2, light: true }),
      rock(-2.36, -1.88, 0.9, 1.32),
      rock(0, -0.32, 1.13, 1.02, { bell: 1, light: true }),
      rock(2.35, 1.65, 0.9, 0.82),
      rock(4.58, 0.19, 1.3, 1.19, { bell: 0, light: true }),
      rock(2.45, -1.79, 0.9, 1.34),
      rock(0, -3.23, 1.34, 1.69, { home: true }),
    ],
    bridges: [],
    lights: [2, 4, 6],
    intro: 'Ring the bells in dot order, from one to three.',
  },
]

export function start(index = 0) {
  const level = worlds[index]
  const { x, z, y } = level.islands[0]
  return {
    index,
    level,
    x,
    z,
    y,
    vx: 0,
    vz: 0,
    vy: 0,
    facing: 0.32,
    ground: 0,
    checkpoint: 0,
    sun: new Set(),
    switch: 0,
    bridges: level.bridges.map(() => 0),
    t: 0,
    step: 0,
    jumpTime: 0,
    grace: 0.1,
    hop: 0,
    lock: 0,
    events: [],
    message: '',
    until: 0,
    won: false,
    falls: 0,
  }
}

export function bridgeActive(s, i) {
  return s.index === 0 ? s.switch > 0 : s.switch === i + 1
}

export function reachable(s, id) {
  const bridge = s.level.bridges.findIndex(([, b]) => b === id)
  return bridge === -1 || (bridgeActive(s, bridge) && s.bridges[bridge] > 0.98)
}
export function open(s) {
  return s.sun.size === 3 && (s.index === 2 ? s.switch === 3 : s.switch > 0)
}
export function prompt(s) {
  if (s.won) return s.index === 2 ? 'All nine lights are home!' : 'The lantern is glowing!'
  if (s.t < s.until) return s.message
  const p = s.level.islands[s.ground]
  if (p?.bell !== undefined) {
    if (!s.index && !s.switch) return 'Ring the bell to raise the bridge.'
    if (s.index === 1)
      return !s.switch
        ? 'Turn the windmill to raise a bridge.'
        : 'Turn the windmill to move the bridge.'
    if (s.index === 2 && s.switch < 3) return 'Ring bell ' + (s.switch + 1) + ' next.'
  }
  if (open(s)) return 'Take the lights to the round door.'
  if (p?.light && !s.sun.has(s.ground) && !reachable(s, s.ground))
    return 'This firefly needs a bridge. Go back to the bell.'
  if (p?.home && s.sun.size < 3) return 'The cottage needs three fireflies.'
  if (s.index === 2 && s.switch < 3) return 'Play 1 · 2 · 3. Look for bell ' + (s.switch + 1) + '.'
  if (s.index === 1 && s.switch && s.sun.size < 3) return 'Return to the bell to switch bridges.'
  if (!s.switch) return s.level.intro
  return 'Catch the floating golden fireflies.'
}
function tell(s, message, time = 2) {
  s.message = message
  s.until = s.t + time
}
export function actionLabel(s) {
  const p = s.level.islands[s.ground]
  if (s.won) return s.index === worlds.length - 1 ? 'Play again' : 'Next chapter'
  if (p?.bell === undefined) return ''
  if (s.index === 1) return 'Turn mill'
  if (s.index === 2 && s.switch === 3) return ''
  return 'Ring bell'
}
function use(s) {
  const p = s.level.islands[s.ground]
  if (!actionLabel(s)) {
    tell(
      s,
      s.index === 2 && !open(s)
        ? 'Stand on a bell island to play its note.'
        : open(s)
          ? 'Hop to the cottage door.'
          : 'Hop onto the island with the brass bell.',
    )
    return
  }
  s.events.push(['bell', p.bell])
  if (s.index === 0) {
    s.switch = 1
    tell(s, 'The bridge is up!')
  } else if (s.index === 1) {
    s.switch = s.switch === 1 ? 2 : 1
    tell(s, s.switch === 1 ? 'A path to the far bank!' : 'A path to the mill!')
  } else if (s.switch === p.bell) {
    s.switch++
    tell(
      s,
      s.switch === 3 ? 'The lullaby is complete!' : 'Lovely! Now ring bell ' + (s.switch + 1) + '.',
    )
  } else {
    s.switch = p.bell === 0 ? 1 : 0
    tell(s, 'Try the tune again. Next is bell ' + (s.switch + 1) + '.')
    s.events.push(['miss'])
  }
}

export function bridgePoints(level, i) {
  const [a, b] = level.bridges[i].map((j) => level.islands[j])
  const dx = b.x - a.x,
    dz = b.z - a.z
  const len = Math.hypot(dx, dz)
  return { a, b, dx, dz, len }
}

// Return the highest valid floor directly below the feet, including sloped planks.
export function floorAt(s, x, z, ceiling = Infinity) {
  let y = -1,
    id = -1
  s.level.islands.forEach((p, i) => {
    if (p.y > y && p.y <= ceiling && (x - p.x) ** 2 + (z - p.z) ** 2 <= (p.r + 0.07) ** 2) {
      y = p.y
      id = i
    }
  })
  s.bridges.forEach((height, i) => {
    if (height < 0.98) return
    const { a, b, dx, dz, len } = bridgePoints(s.level, i)
    const u = ((x - a.x) * dx + (z - a.z) * dz) / len
    const v = ((z - a.z) * dx - (x - a.x) * dz) / len
    if (Math.abs(v) > 0.59 || u < a.r - 0.2 || u > len - b.r + 0.2) return
    const t = Math.min(1, Math.max(0, (u - a.r) / (len - a.r - b.r)))
    const h = a.y + (b.y - a.y) * t
    if (h <= ceiling && id === -1) {
      y = h
      id = -2 - i
    }
  })
  return { y, id }
}

export function step(s, dt, input = {}) {
  s.t += dt
  if (s.won) return
  s.bridges.forEach((v, i) => {
    s.bridges[i] = Math.min(1, Math.max(0, v + (bridgeActive(s, i) ? 1 : -1) * dt * 1.8))
  })
  if (s.lock > 0) {
    s.lock -= dt
    return
  }
  if (input.use) use(s)
  // A short jump buffer and coyote time make tiny ledges forgiving.
  s.jumpTime = input.jump ? 0.14 : s.jumpTime - dt
  s.grace = s.ground !== -1 ? 0.105 : s.grace - dt
  if (s.jumpTime > 0 && s.grace > 0) {
    s.vy = 5.85
    s.grace = s.jumpTime = 0
    s.ground = -1
    s.events.push(['hop'])
  }
  const { x = 0, z = 0 } = input
  const mag = Math.max(1, Math.hypot(x, z))
  const k = 1 - Math.exp(-dt * (s.ground === -1 ? 16 : 26))
  s.vx += ((x / mag) * 3.53 - s.vx) * k
  s.vz += ((z / mag) * 3.53 - s.vz) * k
  if (x * x + z * z > 0.015) {
    const d = Math.atan2(x, z) - s.facing
    s.facing += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 18)
  }
  s.x += dt * s.vx
  s.z += dt * s.vz
  const last = s.y
  s.vy -= 16.6 * dt
  s.y += s.vy * dt
  const floor = floorAt(s, s.x, s.z, last + (s.ground === -1 ? 0.001 : 0.08))
  if (floor.id !== -1 && s.vy <= 0 && s.y <= floor.y + (s.ground === -1 ? 0 : 0.08)) {
    if (s.ground === -1) {
      s.events.push(['land'])
      s.hop = 1
    }
    s.ground = floor.id
    s.y = floor.y
    s.vy = 0
    s.step += Math.hypot(s.vx, s.vz) * dt * 5.35
  } else s.ground = -1
  s.hop = Math.max(0, s.hop - dt * 5)
  const p = s.level.islands[s.ground]
  if (p) {
    s.checkpoint = s.ground
    if (
      p.light &&
      reachable(s, s.ground) &&
      !s.sun.has(s.ground) &&
      Math.hypot(s.x - p.x, s.z - p.z) < 0.92
    ) {
      s.sun.add(s.ground)
      s.events.push(['light', s.sun.size])
      tell(s, s.sun.size === 3 ? 'All three fireflies!' : s.sun.size + ' of 3 fireflies', 1.25)
    }
    if (p.home && open(s) && Math.hypot(s.x - p.x, s.z - p.z) < 0.98) {
      s.x = p.x
      s.z = p.z + 0.91
      s.vx = s.vz = 0
      s.won = true
      s.events.push(['win'])
    }
  }
  if (s.y < -0.11) {
    s.events.push(['splash', s.x, s.z])
    const safe = s.level.islands[s.checkpoint]
    Object.assign(s, {
      x: safe.x,
      z: safe.z + (safe.home ? 0.91 : 0),
      y: safe.y,
      ground: s.checkpoint,
      vx: 0,
      vz: 0,
      vy: 0,
      jumpTime: 0,
      lock: 0.25,
      facing: 0.3,
      hop: 1,
      falls: s.falls + 1,
    })
  }
}
