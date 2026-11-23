import type { WeatherFrame } from '../world/weather'

export class WeatherAudio {
  private readonly buffer: AudioBuffer
  private readonly rain: ReturnType<WeatherAudio['loop']>
  private readonly wind: ReturnType<WeatherAudio['loop']>
  private lastThunder?: string

  constructor(private readonly context: AudioContext, private readonly output: GainNode) {
    this.buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate)
    const samples = this.buffer.getChannelData(0)
    let seed = 397531
    for (let index = 0; index < samples.length; index++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      samples[index] = (seed / 2147483648 - 1)
    }
    this.rain = this.loop('bandpass', 1550)
    this.wind = this.loop('lowpass', 310)
  }

  sync(weather?: WeatherFrame, covered = false, world = '') {
    const now = this.context.currentTime
    const shelter = covered ? .27 : 1
    const rain = weather?.rain ?? 0, wind = weather?.wind ?? 0
    const ash = weather?.ash ?? 0
    this.rain.gain.gain.setTargetAtTime(rain * .5 * shelter, now, .22)
    this.wind.gain.gain.setTargetAtTime(Math.min(.65, wind ** 1.35 * .54 + ash * .1) * shelter, now, .24)
    this.rain.filter.frequency.setTargetAtTime(covered ? 640 : 1480 + rain * 680, now, .24)
    this.wind.filter.frequency.setTargetAtTime(145 + wind * (covered ? 85 : 330) + ash * (covered ? 65 : 290), now, .36)
    if (weather?.thunder === undefined) return
    const event = world + ':' + weather.thunder
    if (event === this.lastThunder) return
    this.lastThunder = event
    this.thunder(now, shelter)
  }

  private loop(type: BiquadFilterType, frequency: number) {
    const gain = this.context.createGain()
    const filter = this.context.createBiquadFilter()
    const input = this.context.createBufferSource()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = .48
    gain.gain.value = 0
    input.buffer = this.buffer
    input.loop = true
    input.connect(filter).connect(gain).connect(this.output)
    input.start()
    return { gain, filter }
  }

  private thunder(now: number, shelter: number) {
    const source = this.context.createBufferSource()
    const rumble = this.context.createBiquadFilter()
    const gain = this.context.createGain()
    source.buffer = this.buffer
    rumble.type = 'lowpass'
    rumble.frequency.setValueAtTime(490, now)
    rumble.frequency.exponentialRampToValueAtTime(82, now + 2.15)
    gain.gain.setValueAtTime(.005, now)
    gain.gain.exponentialRampToValueAtTime(.9 * shelter, now + .11)
    gain.gain.exponentialRampToValueAtTime(.002, now + 2.15)
    source.connect(rumble).connect(gain).connect(this.output)
    source.onended = () => gain.disconnect()
    source.start(now, .55, 2.2)
  }
}
