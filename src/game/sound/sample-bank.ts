import { sampleUrl, type Clip } from './samples'

export interface Mix {
  gain: number
  rate?: number
  pan?: number
  cutoff?: number
}

export class SampleBank {
  private readonly ready = new Map<Clip, AudioBuffer>()
  private readonly pending = new Map<Clip, Promise<AudioBuffer | undefined>>()
  private voices = 0

  constructor(private readonly context: AudioContext) {}

  get(clip: Clip) { return this.ready.get(clip) }

  load(clip: Clip): Promise<AudioBuffer | undefined> {
    const ready = this.get(clip)
    if (ready) return Promise.resolve(ready)
    const pending = this.pending.get(clip)
    if (pending) return pending
    const promise = fetch(sampleUrl(clip)).then(async response => {
      if (!response.ok) return
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer())
      this.ready.set(clip, buffer)
      return buffer
    }).catch(() => undefined).finally(() => {
      if (this.ready.has(clip)) this.pending.delete(clip)
    })
    this.pending.set(clip, promise)
    return promise
  }

  play(buffer: AudioBuffer, output: AudioNode, mix: Mix, priority = false) {
    if (this.context.state !== 'running' || this.voices >= (priority ? 24 : 18)) return
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = mix.rate ?? 1
    const gain = this.context.createGain()
    gain.gain.value = mix.gain
    const nodes: AudioNode[] = [source, gain]
    if (mix.cutoff) {
      const filter = this.context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = mix.cutoff
      nodes.push(filter)
    }
    if (mix.pan && typeof this.context.createStereoPanner === 'function') {
      const pan = this.context.createStereoPanner()
      pan.pan.value = mix.pan
      nodes.push(pan)
    }
    nodes.forEach((node, index) => node.connect(nodes[index + 1] ?? output))
    this.voices++
    source.onended = () => {
      this.voices--
      for (const node of nodes) node.disconnect()
    }
    source.start()
  }
}
