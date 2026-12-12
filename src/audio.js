// Tiny plucked ostinato and tuned glass bells. Everything is synthesized locally.
export class Music {
  constructor(enabled) {
    this.enabled = enabled
    this.last = -1
  }
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.gain = this.ctx.createGain()
      this.gain.connect(this.ctx.destination)
    }
    this.ctx.resume().catch(() => {})
    this.volume()
  }
  volume() {
    if (this.ctx)
      this.gain.gain.setTargetAtTime(this.enabled ? 0.52 : 0, this.ctx.currentTime, 0.035)
  }
  tone(freq, length = 0.6, amplitude = 0.15, delay = 0, end = freq) {
    const c = this.ctx
    if (!this.enabled || !c || c.state === 'suspended') return
    const t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain()
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(end, t + length)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(amplitude, t + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    o.connect(g).connect(this.gain)
    o.start(t)
    o.stop(t + length + 0.02)
  }
  bell(n, delay = 0) {
    this.tone(n, 1.68, 0.15, delay)
    this.tone(n * 2.013, 0.82, 0.055, delay)
    this.tone(n * 3.01, 0.31, 0.018, delay)
  }
  score(s) {
    const beat = Math.floor(s.t / 0.49)
    if (beat === this.last || s.won) return
    this.last = beat
    const transpose = [1, 0.89, 0.75][s.index]
    const note = [
      392, 0, 587, 659, 0, 494, 440, 0, 330, 0, 392, 494, 587, 0, 0, 0, 294, 392, 0, 440, 0, 587,
      494, 0, 330, 0, 294, 0, 247, 0, 0, 0,
    ][beat % 32]
    if (note) this.tone(note * transpose, 2.35, 0.049)
    if (beat % 4 === 0)
      this.tone(transpose * [98, 147, 82.4, 123.5, 110, 165, 98, 147][(beat / 4) % 8], 3, 0.083)
  }
  play([name, n]) {
    if (name === 'hop') this.tone(310, 0.19, 0.09, 0, 615)
    if (name === 'land') this.tone(132, 0.17, 0.097, 0, 70)
    if (name === 'light') [659, 784, 988].slice(0, n + 1).forEach((v, i) => this.bell(v, 0.095 * i))
    if (name === 'bell') this.bell([523, 659, 784][n])
    if (name === 'miss') this.tone(363, 0.46, 0.13, 0.25, 196)
    if (name === 'splash')
      [330, 496, 525, 380].forEach((v, i) => this.tone(v, 0.24, 0.085, 0.068 * i, v * 1.64))
    if (name === 'win')
      [392, 494, 587, 784, 988, 1175, 1568].forEach((v, i) => this.bell(v, 0.156 * i))
  }
}
