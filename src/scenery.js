import * as T from 'three'
import { TAU, group, mesh, glow, shadow, Craft, random } from './craft.js'
import { bridgePoints } from './journey.js'

const palettes = [
  [0x3c7928, 0x65a232, 0xabbd39, 0x255322, 0x97bb41],
  [0x864114, 0xc76616, 0xffb421, 0xc3701f, 0xa8a52b],
  [0x2c6e68, 0x488677, 0x3a626c, 0x225462, 0x74a98d],
]
const snow = 0xe5f6ff

// Irregular fluted edges, planar tops and continuous bark UVs around the sides.
function disk(parent, p, kit, rng, winter, autumn) {
  const n = 48,
    ring = []
  for (let j = 0; j < n; j++) ring.push(1 + rng() * 0.047 + 0.023 * Math.sin(j * 0.9))
  for (const cap of [false, true]) {
    const { r, y } = p,
      positions = [],
      uvs = [],
      indices = [],
      colors = []
    const rows = cap
      ? [
          [0, 1, y],
          [0.53, 1, y],
          [0.92, 0.99, y],
          [0.99, 0.93, y - 0.052],
          [1.011, 0.67, y - 0.153],
          [0.96, 0.47, y - 0.23],
        ]
      : [
          [0.94, 0.64, y - 0.092],
          [0.982, 1, y - 0.33],
          [0.99, 0.85, 0.18],
          [1.1, 0.32, -0.091],
        ]
    rows.forEach(([s, l, h], k) => {
      for (let i = 0; i <= n; i++) {
        const a = (i * TAU) / n,
          u = Math.cos(a),
          v = Math.sin(a),
          jitter = ring[i % n]
        const radius = r * s * jitter
        const height = h + (k >= 3 ? 0.052 * Math.sin(3 * a) + 0.04 * Math.sin(7 * a) : 0)
        positions.push(radius * u, height, radius * v)
        if (cap) uvs.push(0.5 + 0.457 * s * u, 0.5 + 0.457 * s * v)
        else uvs.push((i / n) * 4, h / 1.45)
        const tone = l * (cap ? 1 : 1.09 - (jitter - 1) * 3)
        colors.push(tone, tone, tone)
        if (k > 0 && i < n) {
          const b = (k - 1) * (n + 1) + i,
            c = b + n + 1
          indices.push(b, b + 1, c, b + 1, c + 1, c)
        }
      }
    })
    const geo = new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const mat = kit.material(cap ? (winter ? 'fur' : 'moss') : winter ? 'stone' : 'bark').clone()
    mat.vertexColors = true
    mat.color.set(
      cap ? (winter ? snow : autumn ? 0xffb666 : 0xc3ee9f) : winter ? 0x8090a1 : 0xd9bfa2,
    )
    const m = mesh(parent, geo, mat, p.x, 0, p.z)
    m.receiveShadow = m.castShadow = true
  }
}

function mushroom(k, x, y, z, s, rng) {
  k.add(
    'rod',
    0xfce8c8,
    x,
    y + 0.26 * s,
    z,
    0.089 * s,
    0.54 * s,
    0.089 * s,
    'matte',
    0,
    0,
    (rng() - 0.5) * 0.21,
  )
  k.add('bean', 0xffdeac, x, y + 0.445 * s, z, 0.33 * s, 0.084 * s, 0.33 * s)
  k.add('bean', 0xdd3012, x, y + 0.516 * s, z, 0.346 * s, 0.231 * s, 0.346 * s)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 5,
      r = i === 5 ? 0 : 0.209
    k.add(
      'pebble',
      0xffedc4,
      x + Math.cos(a) * r * s,
      y + (r ? 0.682 : 0.749) * s,
      z + Math.sin(a) * r * s,
      0.053 * s,
      0.036 * s,
      0.053 * s,
    )
  }
}
function pumpkin(k, x, y, z, s) {
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7
    k.add(
      'bean',
      i % 2 ? 0xf87c0b : 0xeb6106,
      x + 0.205 * s * Math.sin(a),
      y + 0.274 * s,
      z + 0.205 * s * Math.cos(a),
      s * 0.152,
      s * 0.28,
      s * 0.183,
      'matte',
      0,
      a,
    )
  }
  k.add('rod', 0x61532a, x, y + s * 0.53, z, 0.046 * s, 0.186 * s, 0.046 * s, 'matte', 0, 0, -0.19)
  k.add('leaf', 0x738320, x, y + s * 0.51, z, 0.21 * s, 0.29 * s, 0.24 * s, 'leaf', 1, -1.67)
}
function lantern(k, x, y, z, s) {
  k.add('rod', 0xf5e9cc, x, y + 0.42 * s, z, 0.052 * s, 0.85 * s, 0.052 * s, 'oak')
  k.add('drum', 0xc67321, x, y + 0.82 * s, z, 0.173 * s, 0.093 * s, 0.173 * s, 'brass')
  k.add('rod', 0xffc45a, x, y + 1.01 * s, z, 0.127 * s, 0.315 * s, 0.127 * s, 'shine')
  k.add('tip', 0x624635, x, y + 1.235 * s, z, 0.221 * s, 0.19 * s, 0.221 * s, 'matte')
  k.add('tip', snow, x, y + 1.285 * s, z, 0.175 * s, 0.146 * s, 0.175 * s)
}
function flower(k, x, y, z, s, color) {
  k.add('rod', 0x557d32, x, y + 0.5 * s, z, 0.023 * s, s, 0.023 * s)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    k.add(
      'pebble',
      color,
      x + 0.168 * s * Math.sin(a),
      y + s,
      z + 0.168 * s * Math.cos(a),
      0.112 * s,
      0.065 * s,
      0.148 * s,
      'matte',
      -0.25,
      a,
    )
  }
  k.add('bean', 0xffb313, x, y + s * 1.048, z, 0.103 * s, 0.075 * s, 0.103 * s)
}
function spruce(k, x, y, z, s, winter, rng) {
  k.add('rod', 0x68432c, x, y + s * 0.34, z, s * 0.044, s * 0.69, s * 0.044, 'bark')
  for (let i = 0; i < 4; i++) {
    const w = s * (0.214 - 0.034 * i),
      h = s * (0.42 - i * 0.038),
      base = y + s * (0.332 + i * 0.177)
    k.add(
      'tip',
      winter ? 0x245b59 : 0x356129,
      x,
      base,
      z,
      w * 0.89,
      h,
      w * 0.89,
      'moss',
      0,
      rng() * 6,
      0,
    )
    // Radial sprays of needles at three depths keep the canopy irregular.
    for (let j = 0; j < 39; j++) {
      const a = j * 2.4,
        dy = (j % 3) * 0.144,
        length = w * (0.96 + rng() * 0.34 - dy)
      const c = winter
        ? j % 4 === 0
          ? 0x275454
          : snow
        : [0x295520, 0x427328, 0x375421, 0x213e1b][j % 4]
      for (let l = 0; l < 3; l++)
        k.add(
          'leaf',
          c,
          x + Math.sin(a) * length * 0.27,
          base + h * (dy + 0.04) + rng() * 0.075,
          z + Math.cos(a) * length * 0.27,
          length * 0.35,
          length * (0.71 + rng() * 0.22),
          length * 0.77,
          'leaf',
          1.77 + rng() * 0.3,
          a + (l - 1) * 0.25,
        )
    }
    if (winter)
      k.add(
        'tip',
        snow,
        x,
        base + s * 0.033,
        z,
        w * 0.79,
        h * 0.91,
        w * 0.79,
        'fur',
        0,
        rng() * 6,
        0,
      )
  }
}

function islandPlants(kit, p, level, rng) {
  const { x, y, z, r } = p,
    winter = level === 2,
    autumn = level === 1,
    colors = palettes[level]
  const pick = () => colors[Math.floor(rng() * colors.length)]
  for (let i = 0; i < 62; i++) {
    const a = (i * TAU) / 62,
      u = Math.cos(a),
      v = Math.sin(a),
      h = 0.055 + rng() * 0.117
    const tint = winter ? snow : pick()
    kit.add(
      'bean',
      winter ? snow : 0xbbd28b,
      x + r * u,
      y - 0.136 + rng() * 0.061,
      z + r * v,
      h * 1.18,
      h * 0.93,
      h,
      winter ? 'fur' : 'moss',
    )
    if (!winter)
      for (let b = 0; b < 6; b++) {
        const dx = 0.069 * rng()
        kit.add(
          'leaf',
          tint,
          x + (r + dx) * u,
          y - 0.089 + rng() * 0.058,
          z + (r + dx) * v,
          0.035,
          0.035 + rng() * 0.061,
          0.063,
          'leaf',
          rng() * 2,
          a + b,
        )
      }
    if (rng() > 0.52)
      kit.add('rock', 0x8c8979, x + r * u, 0.036, z + r * v, h * 1.55, h * 1.85, h * 1.5, 'stone')
    if (!winter && rng() > 0.5) {
      const length = 0.1 + rng() * 0.29
      for (let j = 0; j < 5; j++) {
        const t = (j + 1) / 5
        kit.add(
          'leaf',
          pick(),
          x + (r + 0.066) * u,
          y - t * length - 0.07,
          z + (r + 0.066) * v,
          0.087,
          0.106,
          0.1,
          'leaf',
          2.8,
          Math.PI - a,
          0,
        )
      }
    }
  }
  for (let i = 0; i < (winter ? 17 : 74); i++) {
    const a = rng() * TAU,
      d = (0.74 + rng() * 0.257) * r
    const bx = x + Math.cos(a) * d,
      bz = z + Math.sin(a) * d
    const h = (0.046 + rng() ** 2 * 0.27) * (winter ? 0.68 : 1)
    for (let j = 0; j < 5; j++)
      kit.add(
        'leaf',
        pick(),
        bx,
        y - 0.025,
        bz,
        h * (0.15 + rng() * 0.26),
        h * (0.7 + rng()),
        h,
        'leaf',
        rng() * 0.68,
        j * 1.26 + a,
      )
    if (i % 9 === 2 && !winter)
      flower(kit, bx, y, bz, 0.134 + 0.189 * rng(), autumn ? 0xffb828 : 0xfff3d9)
  }
  if (winter) {
    if (!p.home && p.bell === undefined)
      lantern(kit, x + (x > 0 ? 0.72 : -0.72) * r, y, z - 0.29 * r, 0.68)
  } else {
    const a = (x > 0 ? 0.05 : Math.PI) + rng() * 2.38 - 1.09
    for (let i = 0; i < 3; i++) {
      const angle = a + i * 0.21
      ;(autumn ? pumpkin : mushroom)(
        kit,
        x + Math.cos(angle) * r * 0.86,
        y,
        z + Math.sin(angle) * r * 0.87,
        (i === 0 ? 0.49 + rng() * 0.27 : 0.286) + 0.12 * rng(),
        rng,
      )
    }
  }
}

function shore(k, level, rng) {
  const winter = level === 2
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * TAU,
      x = 6.47 * Math.cos(a),
      z = 4.65 * Math.sin(a)
    const h = 0.075 + rng() ** 3 * 0.39
    k.add(
      'rock',
      winter ? 0x8594ae : 0xa5a08a,
      x,
      -0.019,
      z,
      h * 1.14,
      h,
      h * 1.16,
      'stone',
      0,
      rng() * 4,
    )
    if (winter) k.add('rock', snow, x, h * 0.64, z, h * 0.91, h * 0.39, h * 0.91)
    else {
      for (let j = 0; j < 8; j++)
        k.add(
          'leaf',
          palettes[level][j % 5],
          x,
          0,
          z,
          0.1,
          0.24 + rng() * 0.42,
          0.34,
          'leaf',
          0.37 * rng(),
          j * 0.79,
        )
      if (i % 5 === 1)
        for (let j = 0; j < 3; j++) {
          const size = 0.44 + rng() * 0.51
          k.add('rod', 0x85a14a, x + j * 0.064, size * 0.5, z - j * 0.064, 0.016, size, 0.016)
          k.add('bean', 0x6e3516, x + j * 0.064, size, z - j * 0.064, 0.049, 0.16, 0.049)
        }
    }
  }
  if (!winter)
    for (let i = 0; i < 55; i++) {
      const a = rng() * TAU,
        r = Math.sqrt(rng()) * 0.87
      const x = 6.53 * r * Math.cos(a),
        z = 4.68 * r * Math.sin(a),
        w = 0.064 + 0.19 * rng()
      k.add('rod', i % 2 ? 0x63943c : 0x417c39, x, 0.012, z, w, 0.017, w * 0.83)
      if (i % 5 === 0) flower(k, x, 0, z, 0.19, 0xffadc5)
    }
  for (const [x, z, s] of [
    [-5.51, -1.89, 2.91],
    [-4.59, -2.68, 3.42],
    [-3.62, -3.62, 2.24],
    [3.58, -3.24, 2.47],
    [4.61, -2.68, 3.44],
    [5.61, -1.7, 2.48],
  ]) {
    if (level === 1 && x < 0) continue
    spruce(k, x, 0, z, s, winter, rng)
  }
}

// Individual shingles, a round door and brass portholes give the house its scale.
function cottage(parent, p, maps, k, winter) {
  const { x, y } = p,
    z = p.z - 0.34
  k.add('drum', 0xffe6ba, x, y + 0.603, z, 0.94, 1.205, 0.79, 'oak')
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU
    k.add(
      'rod',
      0xecd1aa,
      x + 0.94 * Math.sin(a),
      y + 0.6,
      z + 0.791 * Math.cos(a),
      0.04,
      1.16,
      0.04,
      'oak',
    )
  }
  k.add('tip', 0x542a1d, x, y + 1.69, z, 1.29, 1.24, 1.16, 'bark')
  for (let row = 0; row < 5; row++) {
    const size = 1.19 - row * 0.216,
      n = 24 - 4 * row
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * (row % 2)) * TAU) / n
      k.add(
        'bean',
        winter ? snow : [0xfd5637, 0xdd4c27, 0xff6634][i % 3],
        x + size * Math.sin(a),
        y + 1.12 + row * 0.225,
        z + size * 0.91 * Math.cos(a),
        0.228,
        0.079,
        0.26,
        winter ? 'fur' : 'stone',
        0.77,
        a,
      )
    }
  }
  k.add('box', 0x854633, x + 0.54, y + 1.84, z - 0.26, 0.288, 0.94, 0.287, 'stone')
  k.add('box', 0xb16c4d, x + 0.54, y + 2.32, z - 0.26, 0.352, 0.127, 0.358, 'stone')
  k.add('ball', 0x854629, x, y + 2.24, z, 0.23, 0.11, 0.227)
  k.add('drum', 0x194545, x, y + 0.46, z + 0.802, 0.45, 0.098, 0.45, 'matte', Math.PI / 2)
  k.add('ring', 0xfed376, x, y + 0.46, z + 0.865, 0.445, 0.445, 0.44, 'brass')
  k.add('bean', 0xffd470, x + 0.244, y + 0.416, z + 0.892, 0.051, 0.051, 0.051, 'brass')
  for (const dx of [-0.644, 0, 0.644]) {
    const h = dx === 0 ? 0.629 : 0.714,
      u = dx === 0 ? 0.87 : 0.623,
      size = dx === 0 ? 0.154 : 0.185
    k.add('drum', 0xffda6d, x + dx, y + h, z + u, size, 0.078, size, 'shine', Math.PI / 2)
    k.add('ring', 0x6c3923, x + dx, y + h, z + u + 0.048, size, size, size, 'matte')
    k.add('box', 0x914b24, x + dx, y + h, z + u + 0.052, 0.026, size * 2, 0.032)
    k.add('box', 0x914b24, x + dx, y + h, z + u + 0.054, size * 2, 0.026, 0.032)
    glow(parent, maps, x + dx, y + h, z + u + 0.113, 1.08, 0.46)
  }
  for (let j = 0; j < 3; j++)
    k.add(
      'box',
      0xc69362,
      x,
      y + 0.057 - j * 0.018,
      z + 0.98 + j * 0.144,
      0.88,
      0.056,
      0.161,
      'oak',
    )
  const beacon = glow(parent, maps, x, y + 0.56, z + 1.05, 2.66, 0.24)
  const door = mesh(
    parent,
    new T.CircleGeometry(0.41, 40),
    new T.MeshBasicMaterial({ color: 0xffd369 }),
    x,
    y + 0.46,
    z + 0.9,
  )
  shadow(parent, maps, x, y + 0.024, z, 2.52, 2.07)
  return (ready) => {
    door.visible = ready
    beacon.material.opacity = ready ? 0.87 : 0.17
  }
}

function windmill(parent, kit, maps) {
  const x = 0,
    z = -3.49,
    y = 1.44
  kit.add('bell', 0xffe8bf, x, y + 0.94, z, 0.68, 1.88, 0.64, 'fur')
  kit.add('tip', 0xab3922, x, y + 2.22, z, 0.725, 0.82, 0.725)
  kit.add('box', 0x5c432e, x, y + 0.34, z + 0.588, 0.384, 0.661, 0.079)
  const hub = group(parent, x, y + 1.78, z + 0.73),
    mill = new Craft(hub, maps)
  mill.add('ball', 0xd4952c, 0, 0, 0.093, 0.156, 0.156, 0.101, 'brass')
  for (let j = 0; j < 4; j++) {
    const a = (j * TAU) / 4
    mill.add(
      'box',
      0xf0bd86,
      0.657 * Math.cos(a),
      0.657 * Math.sin(a),
      0,
      1.46,
      0.087,
      0.085,
      'oak',
      0,
      0,
      a,
    )
    mill.add(
      'box',
      0xffe1a1,
      0.932 * Math.cos(a),
      0.932 * Math.sin(a),
      -0.027,
      0.884,
      0.32,
      0.041,
      'fur',
      0,
      0,
      a,
    )
    for (let i = 0; i < 5; i++)
      mill.add(
        'box',
        0x9d6535,
        (0.54 + i * 0.2) * Math.cos(a),
        (0.54 + i * 0.2) * Math.sin(a),
        0.019,
        0.032,
        0.314,
        0.029,
        'matte',
        0,
        0,
        a,
      )
  }
  mill.flush(false)
  return hub
}
function makeBridge(parent, maps, level, i) {
  const { a, b, dx, dz, len } = bridgePoints(level, i),
    gap = len - a.r - b.r,
    count = Math.ceil((gap + 0.36) / 0.24)
  const obj = group(parent, a.x, 0, a.z),
    k = new Craft(obj, maps)
  obj.rotation.y = -Math.atan2(dz, dx)
  const rise = (b.y - a.y) / gap
  for (let j = 0; j < count; j++) {
    const t = gap * (j / (count - 1))
    k.add(
      'box',
      j % 2 ? 0xf7e0c3 : 0xd4b592,
      t + a.r,
      a.y + rise * t - 0.051,
      0,
      (gap / (count - 1)) * 0.96,
      0.125,
      1.082,
      'oak',
      0,
      0,
      Math.atan(rise),
    )
    for (const z of [-0.44, 0.44]) {
      k.add('rod', 0x5d472b, t + a.r, a.y + rise * t + 0.014, z, 0.027, 0.016, 0.027, 'brass')
    }
  }
  for (const z of [-0.52, 0.52]) {
    for (const t of [0, gap])
      k.add('rod', 0xbe8f56, t + a.r, a.y + rise * t, z, 0.063, 0.73, 0.063, 'oak')
    k.stick([a.r, a.y + 0.31, z], [a.r + gap, b.y + 0.31, z], 0.026, 0xffcf77, 'matte')
  }
  k.flush(false)
  return obj
}

function brassBell(parent, k, p, maps, notes) {
  const x = p.x,
    z = p.z - 0.57,
    y = p.y
  for (const dir of [-1, 1])
    k.add('rod', 0xefd1a1, x + dir * 0.459, y + 0.557, z, 0.065, 1.114, 0.065, 'oak')
  k.add('box', 0xdeb991, x, y + 1.112, z, 1.205, 0.179, 0.19, 'oak')
  k.add('ring', 0xefe0a7, x, y + 0.995, z, 0.114, 0.14, 0.115, 'brass')
  k.add('bell', 0xffba33, x, y + 0.658, z, 0.29, 0.417, 0.29, 'brass')
  k.add('ball', 0xffc642, x, y + 0.84, z, 0.193, 0.127, 0.193, 'brass')
  k.add('drum', 0xffca42, x, y + 0.456, z, 0.314, 0.082, 0.316, 'brass')
  k.add('bean', 0x804717, x, y + 0.399, z, 0.079, 0.119, 0.079, 'brass')
  const lamp = glow(parent, maps, x, y + 0.644, z + 0.28, 1.5, 0.41)
  const status = mesh(
    parent,
    new T.SphereGeometry(0.087, 12, 8),
    new T.MeshBasicMaterial({ color: 0xffe9a1 }),
    x,
    y + 1.136,
    z + 0.136,
  )
  if (notes) {
    k.add('box', 0x163334, x, y + 1.318, z, 0.759, 0.34, 0.156)
    for (let i = 0; i <= p.bell; i++)
      k.add(
        'bean',
        0xffefb5,
        x + (i - p.bell / 2) * 0.21,
        y + 1.327,
        z + 0.088,
        0.077,
        0.077,
        0.037,
        'shine',
      )
  }
  return { lamp, status }
}

export function buildScenery(parent, level, index, maps) {
  const k = new Craft(parent, maps),
    rng = random(121 + index)
  const winter = index === 2,
    autumn = index === 1
  // A carved walnut plinth with polished brass trim.
  for (const [height, r, d, h, col, mat] of [
    [-0.376, 6.74, 4.92, 0.436, 0x964d29, 'oak'],
    [-0.61, 6.6, 4.81, 0.093, 0x603819, 'oak'],
    [-0.546, 6.77, 4.946, 0.046, 0xca933d, 'brass'],
    [-0.243, 6.82, 4.977, 0.062, 0xffc46a, 'brass'],
    [-0.127, 6.928, 5.075, 0.219, 0x99572b, 'oak'],
    [-0.04, 6.943, 5.095, 0.066, 0xe5b650, 'brass'],
  ])
    k.add('drum', col, 0, height, 0, r, h, d, mat)
  shore(k, index, rng)
  const bells = []
  let door
  for (const p of level.islands) {
    disk(parent, p, k, rng, winter, autumn)
    islandPlants(k, p, index, rng)
    if (p.home) door = cottage(parent, p, maps, k, winter)
    if (p.bell !== undefined) bells[p.bell] = brassBell(parent, k, p, maps, winter)
  }
  const mill = autumn ? windmill(parent, k, maps) : null
  k.flush()
  const bridges = level.bridges.map((_, i) => makeBridge(parent, maps, level, i))
  return (s, ready) => {
    door(ready)
    bells.forEach(({ lamp, status }, i) => {
      const rung = index === 2 ? i < s.switch : s.switch !== 0
      status.material.color.set(rung ? 0x73ffae : 0xffcf76)
      lamp.material.color.set(rung ? 0x70ffd2 : 0xffec97)
      lamp.material.opacity =
        (index === 2 && s.switch === i ? 0.9 : 0.42) + 0.11 * Math.sin(s.t * 4)
    })
    if (mill) mill.rotation.z = s.t * (s.switch === 2 ? -0.61 : 0.44)
    bridges.forEach((b, i) => {
      const f = s.bridges[i]
      b.visible = f > 0.02
      b.position.y = (f * f * (3 - 2 * f) - 1) * 2.2
    })
  }
}
