import { AmbientLoop } from 'slop3.js/audio/ambient'
import { ChimeCloud } from 'slop3.js/audio/chimes'
import type { SampleBank } from '../sample-bank'
import { caveLoop, caveLoops, LOOP_RATE, type CaveLoop } from './cave-loops'
import { caveLoopMix, caveRates, voiceMix } from './cave-mix'
import { CaveReverb } from './cave-reverb'
import type { CaveSpace } from './cave-sense'
import { caveVoice, caveVoices, VOICE_TAKES, type CaveVoice } from './cave-voices'

/** Longest pause between two updates that still counts as listening. */
const LONGEST_STEP = .5
/** Milliseconds between rendering two loops, so entering a cave never costs a frame. */
const STAGGER = 160

/** Everything heard in a cave besides the weather: water, lava, air, falling stones, animals and the echo of it all. */
export class CaveAudio {
  private readonly bus: GainNode
  private readonly reverb: CaveReverb
  private readonly loops: Record<CaveLoop, AmbientLoop>
  private readonly crystals: ChimeCloud
  private readonly buffers = new Map<string, AudioBuffer>()
  private last?: number

  /** `echoed` are the channels whose own sounds the rock throws back. */
  constructor(private readonly context: AudioContext, output: AudioNode, private readonly samples: SampleBank,
    echoed: readonly AudioNode[], private readonly random: () => number = Math.random) {
    this.bus = context.createGain()
    this.reverb = new CaveReverb(context, output)
    this.bus.connect(output)
    this.bus.connect(this.reverb.input)
    for (const channel of echoed) channel.connect(this.reverb.input)
    this.loops = Object.fromEntries(caveLoops.map((kind, i) => [kind, new AmbientLoop(context, this.bus, async () => {
      await new Promise(resolve => setTimeout(resolve, i * STAGGER))
      return this.buffer(kind, LOOP_RATE, () => caveLoop(kind))
    })])) as Record<CaveLoop, AmbientLoop>
    this.crystals = new ChimeCloud(context, this.bus, {
      rate: .55, base: 1175, peak: .03, scale: [0, 4, 6, 7, 11], partials: [[1, 1], [2.756, .34], [5.404, .12]],
    }, random)
  }

  /** Without a cave everything fades out. */
  sync(space?: CaveSpace) {
    this.reverb.shape(space)
    if (!space) return this.silence()
    const now = this.context.currentTime, elapsed = Math.min(LONGEST_STEP, now - (this.last ?? now))
    this.last = now
    const mix = caveLoopMix(space), rates = caveRates(space)
    for (const kind of caveLoops) this.loops[kind].mix(mix[kind].level, mix[kind].cutoff)
    this.crystals.play(Math.max(space.crystal, space.ice * .4))
    for (const kind of caveVoices) if (this.random() < 1 - Math.exp(-rates[kind] * elapsed)) this.occur(kind, space)
  }

  stop() {
    this.reverb.shape()
    this.silence()
  }

  private silence() {
    if (this.last === undefined) return
    this.last = undefined
    for (const loop of Object.values(this.loops)) loop.stop()
  }

  /** Sound once from somewhere in the room. The farther away, the softer and duller. */
  private occur(kind: CaveVoice, { size }: CaveSpace) {
    const { random } = this
    const take = Math.floor(random() * VOICE_TAKES)
    const { sampleRate } = this.context
    const buffer = this.buffer(kind + take, sampleRate, () => caveVoice(kind, sampleRate, take))
    const { level, cutoff } = voiceMix[kind], nearness = 1 - random() * (.35 + size * .4)
    this.samples.play(buffer, this.bus, {
      gain: level * nearness ** 1.5, pan: random() * 1.6 - .8, rate: .86 + random() * .3, cutoff: cutoff * nearness,
    })
  }

  /** Render each sound once and keep it. */
  private buffer(key: string, sampleRate: number, make: () => Float32Array) {
    const known = this.buffers.get(key)
    if (known) return known
    const samples = make(), buffer = this.context.createBuffer(1, samples.length, sampleRate)
    buffer.getChannelData(0).set(samples)
    this.buffers.set(key, buffer)
    return buffer
  }
}
