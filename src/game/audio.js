export class Soundscape {
  constructor() {
    this.ctx = null
    this.master = null
    this.ambience = null
    this.enabled = true
    this.started = false
  }

  async enable() {
    if (!this.enabled) return
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      if (!AudioContext) return
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.18
      this.master.connect(this.ctx.destination)
      this.startAmbience()
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume()
    this.started = true
  }

  startAmbience() {
    const ctx = this.ctx
    const gain = ctx.createGain()
    gain.gain.value = 0.025
    gain.connect(this.master)

    const chords = [
      [130.81, 196.0, 261.63],
      [146.83, 220.0, 293.66],
      [174.61, 261.63, 349.23],
      [130.81, 196.0, 329.63],
    ]
    let chordIndex = 0
    const playChord = () => {
      if (!this.started || !this.enabled) return
      const now = ctx.currentTime
      chords[chordIndex % chords.length].forEach((freq, index) => {
        const osc = ctx.createOscillator()
        const voice = ctx.createGain()
        osc.type = index === 0 ? 'sine' : 'triangle'
        osc.frequency.value = freq
        voice.gain.setValueAtTime(0, now)
        voice.gain.linearRampToValueAtTime(0.5, now + 1.6)
        voice.gain.exponentialRampToValueAtTime(0.001, now + 6.8)
        osc.connect(voice)
        voice.connect(gain)
        osc.start(now)
        osc.stop(now + 7)
      })
      chordIndex += 1
    }

    playChord()
    this.ambience = window.setInterval(playChord, 6200)
  }

  tone(freq, duration = 0.12, type = 'sine', volume = 0.18, delay = 0) {
    if (!this.started || !this.enabled || !this.ctx) return
    const now = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    osc.connect(gain)
    gain.connect(this.master)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  play(kind) {
    if (kind === 'harvest') {
      this.tone(392, 0.1, 'triangle', 0.16)
      this.tone(523, 0.13, 'triangle', 0.12, 0.06)
    } else if (kind === 'coin') {
      this.tone(880, 0.1, 'sine', 0.18)
      this.tone(1175, 0.16, 'sine', 0.14, 0.07)
    } else if (kind === 'machine') {
      this.tone(196, 0.16, 'sine', 0.14)
      this.tone(294, 0.18, 'triangle', 0.1, 0.08)
    } else if (kind === 'buy') {
      this.tone(523, 0.11, 'triangle', 0.13)
      this.tone(659, 0.12, 'triangle', 0.13, 0.08)
      this.tone(784, 0.18, 'triangle', 0.13, 0.16)
    } else if (kind === 'deny') {
      this.tone(180, 0.12, 'sine', 0.11)
    } else if (kind === 'clean') {
      this.tone(659, 0.08, 'sine', 0.12)
      this.tone(784, 0.12, 'sine', 0.1, 0.06)
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled
    if (this.master) this.master.gain.value = enabled ? 0.18 : 0
  }

  destroy() {
    if (this.ambience) window.clearInterval(this.ambience)
    this.ctx?.close()
  }
}
