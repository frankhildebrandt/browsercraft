import { SampleBank } from './sample-bank'
import type { AmbientClip } from './samples'

export class AmbientLoop {
  private level = 0
  private cutoff = 16_000
  private loading = false
  private voice?: { source: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode }

  constructor(private readonly context: AudioContext, private readonly output: AudioNode,
    private readonly samples: SampleBank, private readonly clip: AmbientClip) {}

  mix(level: number, cutoff: number) {
    this.level = level
    this.cutoff = cutoff
    if (this.voice) {
      this.voice.gain.gain.setTargetAtTime(level, this.context.currentTime, .23)
      this.voice.filter.frequency.setTargetAtTime(cutoff, this.context.currentTime, .23)
    } else if (level > .006 && !this.loading) {
      this.loading = true
      void this.samples.load(this.clip).then(buffer => {
        if (buffer && this.level > .006 && this.context.state === 'running') this.start(buffer)
      }).finally(() => { this.loading = false })
    }
  }

  stop() {
    this.level = 0
    if (!this.voice) return
    const { source, gain } = this.voice
    this.voice = undefined
    const now = this.context.currentTime
    gain.gain.setTargetAtTime(0, now, .075)
    source.stop(now + .42)
  }

  private start(buffer: AudioBuffer) {
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = this.context.createGain()
    gain.gain.value = 0
    gain.gain.setTargetAtTime(this.level, this.context.currentTime, .24)
    const filter = this.context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = this.cutoff
    filter.Q.value = .15
    source.connect(filter).connect(gain).connect(this.output)
    source.onended = () => { source.disconnect(); gain.disconnect(); filter.disconnect() }
    source.start(0, Math.random() * buffer.duration)
    this.voice = { source, gain, filter }
  }
}
