import { SampleFiles } from './sample-files'
import { preloadOrder, type Clip } from './samples'

const retryDelay = 10_000

function inIdleTime(run: () => void) {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 500 })
  else setTimeout(run, 60)
}

export interface Mix {
  gain: number
  rate?: number
  pan?: number
  cutoff?: number
}

export class SampleBank {
  private readonly ready = new Map<Clip, AudioBuffer>()
  private readonly encoded = new Map<Clip, Promise<ArrayBuffer | undefined>>()
  private readonly pending = new Map<Clip, Promise<AudioBuffer | undefined>>()
  private readonly retryAt = new Map<Clip, number>()
  private context?: AudioContext
  private decodeTail = Promise.resolve()
  private warmIndex = 0
  private warming = false
  private enabled = false
  private voices = 0

  constructor(private readonly files = new SampleFiles()) {}

  get diagnostics() {
    return { cached: this.encoded.size, decoded: this.ready.size, pending: this.pending.size, voices: this.voices }
  }

  activate(context: AudioContext) {
    this.context = context
    this.warmIndex = 0
    this.schedule()
  }

  preload(enabled: boolean) {
    this.enabled = enabled
    this.schedule()
  }

  get(clip: Clip) { return this.ready.get(clip) }

  load(clip: Clip): Promise<AudioBuffer | undefined> {
    const ready = this.get(clip)
    if (ready) return Promise.resolve(ready)
    const pending = this.pending.get(clip)
    if (pending) return pending
    const context = this.context
    if (!context || (this.retryAt.get(clip) ?? 0) > performance.now()) return Promise.resolve(undefined)
    const promise = this.decode(clip, context)
    this.pending.set(clip, promise)
    return promise
  }

  private bytes(clip: Clip) {
    const loaded = this.encoded.get(clip)
    if (loaded) return loaded
    const loading = this.files.read(clip).catch(() => undefined).then(bytes => {
      if (!bytes) this.encoded.delete(clip)
      return bytes
    })
    this.encoded.set(clip, loading)
    return loading
  }

  private async decode(clip: Clip, context: AudioContext) {
    const bytes = await this.bytes(clip)
    this.encoded.delete(clip)
    try {
      if (bytes) {
        // On-demand playback and the idle queue share a single decoder pipeline.
        const decoding = this.decodeTail.then(() => context.decodeAudioData(bytes))
        this.decodeTail = decoding.then(() => {}, () => {})
        const buffer = await decoding
        this.ready.set(clip, buffer)
        this.retryAt.delete(clip)
        return buffer
      }
    } catch { /* Playback can retry if the sample could not be decoded. */ }
    finally { this.pending.delete(clip) }
    this.retryAt.set(clip, performance.now() + retryDelay)
  }

  private schedule() {
    if (!this.enabled || this.warming || this.warmIndex >= preloadOrder.length) return
    this.warming = true
    inIdleTime(async () => {
      try {
        if (!this.enabled) return
        const clip = preloadOrder[this.warmIndex++]
        if (this.context) await this.load(clip)
        else await this.bytes(clip)
      } finally {
        this.warming = false
        this.schedule()
      }
    })
  }

  play(buffer: AudioBuffer, output: AudioNode, mix: Mix, priority = false) {
    const context = this.context
    if (context?.state !== 'running' || this.voices >= (priority ? 24 : 18)) return
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = mix.rate ?? 1
    const gain = context.createGain()
    gain.gain.value = mix.gain
    const nodes: AudioNode[] = [source, gain]
    if (mix.cutoff) {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = mix.cutoff
      nodes.push(filter)
    }
    if (mix.pan && typeof context.createStereoPanner === 'function') {
      const pan = context.createStereoPanner()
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
