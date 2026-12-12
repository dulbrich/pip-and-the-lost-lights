import * as T from 'three'
import { TAU, Craft, group, mesh, glow, random, disposeTree } from './craft.js'
import { buildPip } from './pip.js'
import { buildScenery } from './scenery.js'
import { open, reachable } from './journey.js'

// Reflection lookup is local to the pool and uses the same panorama as the sky.
// A single draw replaces a second mirrored render of the whole scene.
function pool(parent, level, maps) {
  const uniforms = {
    clock: { value: 0 },
    env: { value: maps.pond },
    dye: { value: new T.Color(level.water) },
    shade: { value: new T.Color(level.sky) },
    centers: {
      value: Array.from({ length: 9 }, (_, i) => {
        const p = level.islands[i]
        return p ? new T.Vector3(p.x, p.z, p.r) : new T.Vector3(100, 100, 0)
      }),
    },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
    varying vec2 surface;
    varying vec3 world;
    void main() {
      surface=vec2(position.x*6.86,-position.y*5.01);
      vec4 pt=modelMatrix*vec4(position,1.);
      world=pt.xyz;
      gl_Position=projectionMatrix*viewMatrix*pt;
    }`,
    fragmentShader: `
    uniform sampler2D env;
    uniform vec3 dye, shade, centers[9];
    uniform float clock;
    varying vec2 surface;
    varying vec3 world;
    void main() {
      vec2 p=surface;
      float shore=9.;
      for(int i=0; i<9; ++i) shore=min(shore,length(p-centers[i].xy)-centers[i].z);
      float t=clock*.68, w=sin(p.x*4.+t*1.7+sin(p.y*8.-t));
      float v=cos(p.y*11.+t*2.+sin(p.x*8.-t));
      float q=sin(p.y*23.+p.x*4.+w*2.+v*2.+t);
      vec3 n=normalize(vec3(.062*w+.035*q,1.,.044*v+.037*q));
      vec3 viewRay=normalize(world-cameraPosition);
      vec3 ray=reflect(viewRay,n);
      vec2 uv=vec2(atan(ray.z,ray.x)*.15915+.5,asin(clamp(ray.y,-1.,1.))*.3183+.5);
      vec3 reflection=texture2D(env,uv).rgb*shade;
      float rim=1.-smoothstep(.02,.18,shore);
      float fade=smoothstep(-.05,.53,shore);
      float sparkle=pow(max(0.,dot(ray,normalize(vec3(.47,.46,-.75)))),120.);
      vec3 col=dye*(.41+.066*q+.079*v)+reflection*.39;
      col*=.27+fade*.77;
      col+=vec3(.35,.7,.62)*rim*max(0.,q)*.43+sparkle*vec3(1.,.74,.29);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  })
  const water = mesh(parent, new T.CircleGeometry(1, 96), mat)
  water.rotation.x = -Math.PI / 2
  water.scale.set(6.86, 5.01, 1)
  return uniforms.clock
}

function firefly(parent, maps, p) {
  const fly = group(parent, p.x, p.y + 0.91, p.z + 0.15)
  const k = new Craft(fly, maps)
  k.add('ball', 0xfff4aa, 0, 0, 0, 0.168, 0.199, 0.165, 'shine')
  k.add('bean', 0x92551a, 0, 0.176, 0, 0.128, 0.115, 0.115)
  k.flush(false)
  const aura = glow(fly, maps, 0, 0, 0.082, 1.89)
  const wings = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.84,
      color: 0xffefc6,
      depthWrite: false,
    }),
    2,
  )
  const m = new T.Object3D()
  fly.add(wings)
  return (s, id) => {
    fly.visible = !s.sun.has(id)
    if (!fly.visible) return
    const t = s.t + id * 1.93,
      active = reachable(s, id)
    fly.position.set(
      p.x + 0.16 * Math.sin(t * 1.7),
      p.y + 0.91 + 0.114 * Math.cos(3 * t),
      p.z + (s.index === 1 && id === 4 ? 0.66 : 0.33) + 0.08 * Math.cos(t),
    )
    fly.rotation.y = 0.28 * Math.sin(2 * t)
    aura.material.opacity = active ? 0.98 : 0.16
    aura.material.color.set(active ? 0xffffff : 0x79bffa)
    fly.scale.setScalar(active ? 1 : 0.69)
    for (let i = 0; i < 2; i++) {
      const d = i * 2 - 1
      m.position.set(d * 0.184, 0.224, 0)
      m.scale.set(0.089, 0.165, 0.052)
      m.rotation.set(0, d * Math.sin(t * 24) * 0.84, -d * 0.752)
      m.updateMatrix()
      wings.setMatrixAt(i, m.matrix)
    }
    wings.instanceMatrix.needsUpdate = true
  }
}

function particles(parent, index) {
  const winter = index === 2,
    n = winter ? 242 : 112,
    rng = random(90)
  const mat = new T.MeshBasicMaterial({
    color: winter ? 0xedfaff : index === 1 ? 0xffb744 : 0xffdf85,
  })
  const motes = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat, n)
  const m = new T.Object3D(),
    marks = []
  for (let i = 0; i < n; i++) {
    const a = TAU * rng(),
      r = Math.sqrt(rng())
    marks.push({
      x: 6 * r * Math.cos(a),
      z: 4.31 * r * Math.sin(a),
      y: 5 * rng(),
      size: 0.01 + rng() * 0.021,
    })
  }
  parent.add(motes)
  motes.frustumCulled = false
  const burst = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat, 36)
  burst.frustumCulled = false
  parent.add(burst)
  let time = -5,
    origin,
    splashed = false
  return (s) => {
    for (const [name, x, z] of s.events) {
      if (['splash', 'bell', 'light', 'win'].includes(name)) {
        splashed = name === 'splash'
        origin = splashed ? [x, 0.05, z] : [s.x, s.y + 0.62, s.z]
        time = s.t
      }
    }
    const age = s.t - time
    burst.visible = age < 0.86
    if (burst.visible) {
      const [x, y, z] = origin
      for (let i = 0; i < 36; i++) {
        const a = i * 2.4,
          r = age * (0.7 + (i % 8) * 0.164)
        m.position.set(
          x + Math.cos(a) * r,
          y + age * (2.4 + (i % 6) * 0.73) - 6.44 * age * age,
          z + Math.sin(a) * r,
        )
        m.scale.setScalar(0.047 * (1.05 - age))
        m.updateMatrix()
        burst.setMatrixAt(i, m.matrix)
        burst.setColorAt(i, new T.Color(splashed ? 0x9ae7ed : 0xffdf72))
      }
      burst.instanceColor.needsUpdate = burst.instanceMatrix.needsUpdate = true
    }
    marks.forEach(({ x, y, z, size }, i) => {
      const t = s.t + i * 5.2
      m.position.set(
        x + 0.31 * Math.sin(t * 0.51),
        winter || index === 1 ? 5 - ((y + s.t * 0.56) % 5) : y + 0.15 * Math.sin(t),
        z + 0.15 * Math.sin(t * 1.6),
      )
      if (index === 1) {
        m.scale.set(size, size * 0.25, size * 1.62)
        m.rotation.set(t, 0.6 * t, t * 0.38)
      } else m.scale.setScalar(size * (winter ? 0.81 : 0.5 + 0.47 * Math.sin(t * 1.8)))
      m.updateMatrix()
      motes.setMatrixAt(i, m.matrix)
    })
    motes.instanceMatrix.needsUpdate = true
  }
}

export function buildWorld(scene, maps, s) {
  const { index, level } = s
  const sky = mesh(
    scene,
    new T.SphereGeometry(59, 64, 40),
    new T.ShaderMaterial({
      uniforms: {
        skyMap: { value: maps.pond },
        wash: { value: new T.Color(level.sky) },
        inlineView: { value: 1 },
        winter: { value: index === 2 ? 1 : 0 },
      },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;
      uniform sampler2D skyMap;
      uniform vec3 wash;
      uniform float inlineView;
      uniform float winter;
      void main() {
        vec3 dir=normalize(ray);
        vec2 uv=vec2(atan(dir.z,dir.x)/6.2831853+.96,asin(dir.y)/3.14159265+.5);
        uv.y=mix(uv.y,min(.99,uv.y*1.75+.023),inlineView);
        vec3 env=texture2D(skyMap,uv,2.5).rgb;
        vec3 col=mix(env,vec3(.011,.047,.041),.19)*wash*mix(.72,.48,inlineView);
        if(winter>.5){
          float stripe=sin(dir.x*7.+dir.z*5.)*.065;
          float aurora=exp(-11.*abs(uv.y-.81-stripe))*(.28+.17*sin(dir.x*34.));
          col=vec3(.009,.022,.065)+col*vec3(.13,.32,.84)+vec3(.013,.47,.48)*aurora;
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.renderOrder = -1
  const anchor = group(scene),
    board = group(anchor)
  const sun = new T.DirectionalLight(level.sun, index === 2 ? 2.4 : 3.28)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.bias = -0.00035
  sun.shadow.radius = 2
  sun.position.set(7.8, 8.8, -5.4)
  board.add(sun, sun.target)
  board.add(
    new T.HemisphereLight(index === 2 ? 0xb2cef9 : 0xfff9ee, 0x766e6b, index === 2 ? 1.16 : 1.08),
  )
  const fill = new T.DirectionalLight(index === 2 ? 0xffba8d : 0xd6eeff, 1.26)
  fill.position.set(-3, 4, 6)
  board.add(fill, fill.target)
  const scenery = buildScenery(board, level, index, maps)
  const water = pool(board, level, maps)
  const flies = level.lights.map((i) => firefly(board, maps, level.islands[i]))
  const bunny = buildPip(board, maps)
  const dust = particles(board, index)
  function setSize(factor) {
    anchor.scale.setScalar(factor)
    sky.material.uniforms.inlineView.value = factor === 1 ? 1 : 0
    const radius = 7.95 * factor
    Object.assign(sun.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
      near: 0.15 * factor,
      far: 25 * factor,
    })
    sun.shadow.normalBias = 0.026 * factor
    sun.shadow.camera.updateProjectionMatrix()
  }
  setSize(1)
  return {
    anchor,
    board,
    sky,
    setSize,
    update(state) {
      water.value = state.t
      scenery(state, open(state))
      bunny(state)
      flies.forEach((fn, i) => fn(state, level.lights[i]))
      dust(state)
    },
    dispose() {
      disposeTree(anchor)
      disposeTree(sky)
    },
  }
}

export function frameCamera(camera, aspect, zoom = 1, pitch = 0.609) {
  camera.aspect = aspect
  camera.fov = 31
  // Keep the whole rim in frame, even on portrait phones.
  const dist = Math.max(21.95, 28.1 / aspect) / zoom
  camera.position.set(0, 0.77 + Math.sin(pitch) * dist, Math.cos(pitch) * dist)
  camera.lookAt(0, 0.77, 0)
  camera.updateProjectionMatrix()
}
