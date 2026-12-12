import * as T from 'three'
import { canvas, mesh } from './craft.js'
import { actionLabel, prompt, worlds } from './journey.js'
import { readPads, clamp } from './input.js'

function heading(pose) {
  const { x, y, z, w } = pose.transform.orientation
  return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y))
}

// The reference space uses meters. The board is placed once, and remains
// stationary as the player leans in. Recenter works seated or standing.
export class Tabletop {
  constructor(renderer, scene) {
    this.renderer = renderer
    this.active = false
    this.paused = false
    this.previous = {}
    const c = canvas(1280, 212)
    this.ctx = c.getContext('2d')
    this.map = new T.CanvasTexture(c)
    this.map.colorSpace = T.SRGBColorSpace
    this.map.anisotropy = 4
    this.panel = mesh(
      scene,
      new T.PlaneGeometry(0.66, 0.1093),
      new T.MeshBasicMaterial({
        map: this.map,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        toneMapped: false,
      }),
    )
    this.panel.visible = false
    renderer.xr.enabled = true
    renderer.xr.setReferenceSpaceType('local')
    renderer.xr.setFramebufferScaleFactor(0.9)
    renderer.xr.setFoveation(0.55)
  }
  async enter(session, ar) {
    this.ar = ar
    this.place = true
    this.paused = false
    this.active = true
    this.lastText = ''
    this.ready = false
    this.previous = null
    try {
      await this.renderer.xr.setSession(session)
      this.ready = true
    } catch (error) {
      this.active = false
      await session.end().catch(() => {})
      throw error
    }
  }
  leave() {
    this.panel.visible = this.active = this.paused = this.ready = false
  }
  read(frame, world, dt) {
    const ref = this.renderer.xr.getReferenceSpace()
    const pose = ref && frame.getViewerPose(ref)
    if (!pose || !this.ready) return null
    const yaw = heading(pose),
      source = frame.session.inputSources
    const now = readPads(source),
      prev = this.previous || now
    this.previous = now
    const edge = (key) => now[key] && !prev[key]
    const root = world.anchor
    if (this.place || edge('center')) {
      const { x, y, z } = pose.transform.position
      root.rotation.y = yaw
      root.position.set(x - 1.01 * Math.sin(yaw), y - 0.62, z - 1.01 * Math.cos(yaw))
      world.board.rotation.y = 0
      world.setSize(0.089)
      world.sky.visible = !this.ar
      this.baseY = y
      this.place = false
      this.renderer.shadowMap.needsUpdate = true
      this.panel.visible = true
    }
    if (edge('pause')) this.paused = !this.paused
    if (!this.paused && (now.turn || now.lift)) {
      world.board.rotation.y += now.turn * dt * 1.65
      root.position.y = clamp(
        root.position.y + now.lift * dt * 0.36,
        this.baseY - 0.95,
        this.baseY - 0.33,
      )
      this.renderer.shadowMap.needsUpdate = true
    }
    this.panel.position.copy(root.position)
    this.panel.rotation.set(0, root.rotation.y, 0, 'YXZ')
    this.panel.translateZ(0.497)
    this.panel.position.y += 0.009
    this.panel.rotation.x = -0.78
    this.hasController = Array.from(source).some((s) => s.gamepad)
    return {
      x: now.x,
      z: now.z,
      jump: edge('jump'),
      use: edge('use'),
      angle: yaw - root.rotation.y - world.board.rotation.y,
    }
  }
  info(s) {
    const hint = this.paused ? 'Y   Resume      ·      B   Return to title' : prompt(s)
    const keys = !this.hasController
      ? 'Pick up your Touch controllers'
      : s.won
        ? 'B   ' + actionLabel(s)
        : 'Left stick   Move     ·     A   Jump     ·     B   ' +
          (actionLabel(s) || 'Use') +
          '     ·     X   Recenter     ·     Y   Pause'
    const title = this.paused
      ? 'Paused'
      : s.index +
        1 +
        ' / ' +
        worlds.length +
        '    ' +
        s.level.title +
        '      ·      ' +
        s.sun.size +
        ' / 3 fireflies'
    const text = title + hint + keys
    if (text === this.lastText) return
    this.lastText = text
    const g = this.ctx
    g.clearRect(0, 0, 1280, 212)
    g.fillStyle = 'rgba(5,34,29,.93)'
    g.beginPath()
    g.roundRect(3, 3, 1274, 206, 38)
    g.fill()
    g.lineWidth = 3
    g.strokeStyle = '#d4bf76'
    g.stroke()
    g.textAlign = 'center'
    g.fillStyle = '#ffdf88'
    g.font = 'bold 38px Georgia,serif'
    g.fillText(title, 640, 54, 1200)
    g.fillStyle = '#fff9e9'
    g.font = 'bold 44px sans-serif'
    g.fillText(hint, 640, 118, 1210)
    g.font = '32px sans-serif'
    g.fillStyle = '#d9eddb'
    g.fillText(keys, 640, 177, 1188)
    this.map.needsUpdate = true
  }
}
