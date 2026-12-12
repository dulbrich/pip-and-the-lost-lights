import * as T from 'three'

export const TAU = Math.PI * 2
export function random(seed = 48) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group()
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geo, mat)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

export function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function texture(c) {
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function radial(stops) {
  const c = canvas(128),
    g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [u, color] of stops) grad.addColorStop(u, color)
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return texture(c)
}

export async function loadMaps() {
  const loader = new T.TextureLoader()
  const [pond, atlas] = await Promise.all(
    ['/pond.webp', '/woodland.webp'].map((url) => loader.loadAsync(url)),
  )
  return mapsFromImages(pond, atlas)
}

export function mapsFromImages(pond, atlas) {
  pond.colorSpace = T.SRGBColorSpace
  pond.wrapS = T.RepeatWrapping
  const maps = { pond }
  const w = atlas.image.width / 2
  for (const [i, key] of ['moss', 'bark', 'stone', 'oak'].entries()) {
    const c = canvas(512)
    c.getContext('2d').drawImage(
      atlas.image,
      (i % 2) * w + 4,
      Math.floor(i / 2) * w + 4,
      w - 8,
      w - 8,
      0,
      0,
      512,
      512,
    )
    maps[key] = texture(c)
  }
  atlas.dispose()
  const glow = radial([
    [0, '#fffce8'],
    [0.08, '#ffe78beb'],
    [0.24, '#ffbc3788'],
    [0.53, '#ff902633'],
    [1, '#ff8b0700'],
  ])
  const contact = radial([
    [0, '#11191bef'],
    [0.48, '#122012ad'],
    [1, '#0c1c1000'],
  ])
  const fur = canvas(256),
    ctx = fur.getContext('2d'),
    rand = random()
  ctx.fillStyle = '#fffdf7'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 12000; i++) {
    const x = 256 * rand(),
      y = 256 * rand()
    ctx.strokeStyle = rand() < 0.6 ? '#a9887635' : '#ffffffae'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x - 5 + rand() * 10, y + 4, x - 4 + 8 * rand(), y + 8)
    ctx.stroke()
  }
  return { ...maps, glow, contact, fur: texture(fur) }
}

export function glow(parent, maps, x, y, z, size, opacity = 1) {
  const mat = new T.SpriteMaterial({
    map: maps.glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity,
    toneMapped: false,
  })
  const obj = new T.Sprite(mat)
  obj.position.set(x, y, z)
  obj.scale.setScalar(size)
  parent.add(obj)
  return obj
}
export function shadow(parent, maps, x, y, z, w, d = w) {
  const mat = new T.MeshBasicMaterial({ map: maps.contact, transparent: true, depthWrite: false })
  const obj = mesh(parent, new T.PlaneGeometry(w, d), mat, x, y, z)
  obj.rotation.x = -Math.PI / 2
  return obj
}

// A batch is local to its parent, so a whole wing, roof or bridge can move as one.
export class Craft {
  constructor(parent, maps) {
    this.parent = parent
    this.maps = maps
    this.bins = new Map()
    this.geos = new Map()
    this.mats = new Map()
  }
  material(key) {
    if (!this.mats.has(key)) {
      let mat
      if (key === 'shine') mat = new T.MeshBasicMaterial({ toneMapped: false })
      else {
        const map = this.maps[key]
        mat = new T.MeshStandardMaterial({
          roughness: key === 'brass' ? 0.33 : key === 'glass' ? 0.17 : 0.87,
          metalness: key === 'brass' ? 0.48 : 0,
          map: map || null,
          bumpMap: map || null,
          bumpScale: map ? (key === 'fur' ? 0.01 : 0.033) : 0,
          side: key === 'leaf' ? T.DoubleSide : T.FrontSide,
        })
      }
      this.mats.set(key, mat)
    }
    return this.mats.get(key)
  }
  geo(key) {
    if (!this.geos.has(key)) {
      const make = {
        ball: () => new T.SphereGeometry(1, 16, 12),
        bean: () => new T.SphereGeometry(1, 8, 6),
        pebble: () => new T.IcosahedronGeometry(1, 0),
        rock: () => new T.DodecahedronGeometry(1, 0),
        box: () => new T.BoxGeometry(1, 1, 1),
        rod: () => new T.CylinderGeometry(1, 1, 1, 9),
        drum: () => new T.CylinderGeometry(1, 1, 1, 48),
        tip: () => new T.ConeGeometry(1, 1, 10),
        bell: () => new T.CylinderGeometry(0.53, 1, 1, 20),
        ring: () => new T.TorusGeometry(1, 0.075, 6, 40),
        leaf: () => {
          const geo = new T.BufferGeometry()
          geo.setAttribute(
            'position',
            new T.Float32BufferAttribute(
              [0, 0, 0, -0.55, 0.52, 0.11, 0, 1, 0.55, 0, 0, 0, 0, 1, 0.55, 0.55, 0.52, 0.11],
              3,
            ),
          )
          geo.computeVertexNormals()
          return geo
        },
      }
      this.geos.set(key, make[key]())
    }
    return this.geos.get(key)
  }
  add(shape, color, x, y, z, w, h = w, d = w, material = 'matte', rx = 0, ry = 0, rz = 0) {
    const key = shape + '-' + material
    if (!this.bins.has(key))
      this.bins.set(key, { geo: this.geo(shape), mat: this.material(material), items: [] })
    const matrix = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
      new T.Vector3(w, h, d),
    )
    this.bins.get(key).items.push({ matrix, color: new T.Color(color) })
  }
  stick(a, b, r, col, mat = 'oak') {
    const aa = new T.Vector3(...a),
      bb = new T.Vector3(...b)
    const dir = bb.clone().sub(aa),
      len = dir.length()
    const angles = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()),
      'YXZ',
    )
    const mid = aa.lerp(bb, 0.5)
    this.add('rod', col, mid.x, mid.y, mid.z, r, len, r, mat, angles.x, angles.y, angles.z)
  }
  flush(cast = true) {
    for (const { geo, mat, items } of this.bins.values()) {
      const obj = new T.InstancedMesh(geo, mat, items.length)
      items.forEach(({ matrix, color }, i) => {
        obj.setMatrixAt(i, matrix)
        obj.setColorAt(i, color)
      })
      obj.castShadow = cast && !mat.isMeshBasicMaterial
      obj.receiveShadow = !mat.isMeshBasicMaterial
      this.parent.add(obj)
    }
    this.bins.clear()
  }
}

export function disposeTree(parent) {
  const data = new Set()
  parent.traverse((o) => {
    if (o.geometry) data.add(o.geometry)
    if (o.material) data.add(o.material)
    if (o.isInstancedMesh) data.add(o)
    if (o.shadow) o.shadow.dispose()
  })
  for (const resource of data) resource.dispose()
  parent.removeFromParent()
}
