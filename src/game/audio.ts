import type { WeatherFrame } from '../world/weather'
import { WeatherAudio } from './weather-audio'

export class Sound {
  private context?: AudioContext
  private master?: GainNode
  private noise?: AudioBuffer
  private weatherAudio?: WeatherAudio
  private volume = .55
  private muted = false

  configure(volume: number, muted: boolean) {
    this.volume = volume
    this.muted = muted
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : volume * .28, this.context.currentTime, .015)
  }

  activate() {
    try {
      if (!this.context) {
        this.context = new AudioContext()
        this.master = this.context.createGain()
        this.master.connect(this.context.destination)
        this.master.gain.value = this.muted ? 0 : this.volume * .28
        this.noise = this.context.createBuffer(1, this.context.sampleRate / 5, this.context.sampleRate)
        const samples = this.noise.getChannelData(0)
        let state = 28361
        for (let index = 0; index < samples.length; index++) {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0
          samples[index] = state / 2147483648 - 1
        }
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => undefined)
    } catch { /* Audio is optional on constrained devices. */ }
  }

  weather(frame?: WeatherFrame, covered = false, world?: string) {
    if (!this.context || !this.master || this.context.state !== 'running') return
    if (frame) this.weatherAudio ??= new WeatherAudio(this.context, this.master)
    this.weatherAudio?.sync(frame, covered, world)
  }

  play(kind: 'mine' | 'place' | 'ui' | 'fire') {
    const context = this.context
    const master = this.master
    if (!context || !master || context.state !== 'running' || this.muted) return
    const time = context.currentTime
    const duration = kind === 'fire' ? .19 : kind === 'mine' ? .17 : .105
    const gain = context.createGain()
    gain.gain.setValueAtTime(kind === 'ui' ? .22 : .48, time)
    gain.gain.exponentialRampToValueAtTime(.001, time + duration)
    gain.connect(master)
    if ((kind === 'mine' || kind === 'fire') && this.noise) {
      const source = context.createBufferSource()
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(kind === 'fire' ? 3850 : 1550, time)
      filter.frequency.exponentialRampToValueAtTime(kind === 'fire' ? 610 : 190, time + duration)
      source.buffer = this.noise
      source.connect(filter).connect(gain)
      source.onended = () => gain.disconnect()
      source.start(time)
      source.stop(time + duration)
      return
    }
    const oscillator = context.createOscillator()
    oscillator.type = kind === 'ui' ? 'sine' : 'triangle'
    oscillator.frequency.setValueAtTime(kind === 'ui' ? 660 : 190, time)
    oscillator.frequency.exponentialRampToValueAtTime(kind === 'ui' ? 520 : 65, time + duration)
    oscillator.connect(gain)
    oscillator.onended = () => gain.disconnect()
    oscillator.start(time)
    oscillator.stop(time + duration)
  }
}
