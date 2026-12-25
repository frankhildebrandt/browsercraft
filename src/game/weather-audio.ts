import type { WeatherFrame } from '../world/weather'
import { AmbientLoop } from 'slop3.js/audio/ambient'
import { CaveAudio } from './sound/cave/cave-audio'
import type { CaveSpace } from './sound/cave/cave-sense'
import { rocketEngine } from './sound/rocket-engine'
import { IceChimes } from './sound/ice-chimes'
import type { Mix, SampleBank } from './sound/sample-bank'
import { ambientClips, type AmbientClip, type Clip } from './sound/samples'
import { distantThunder, weatherMix } from './weather-mix'

export interface AcousticSpace {
  covered: boolean
  deep: boolean
  submerged: boolean
  shore: number
  fire: number
  vacuum?: boolean
  thrust?: number
  /** Strength from 0 to 1 of the air rushing past a falling or gliding listener. */
  rush?: number
  /** The cave around the listener, if there is one. */
  cave?: CaveSpace
}

/** Ambient loops, thunder, synthesised ice pings and the sounds of a cave around the listener. */
export class WeatherAudio {
  private readonly loops: Record<AmbientClip, AmbientLoop>
  private readonly engine: AmbientLoop
  private readonly ice: IceChimes
  private readonly cave: CaveAudio
  private lastThunder?: string

  /** `echoed` are the channels whose own sounds a cave throws back. */
  constructor(context: AudioContext, output: AudioNode, samples: SampleBank, echoed: readonly AudioNode[],
    private readonly event: (clip: Clip, mix: Mix) => void) {
    const entries = ambientClips.map(clip => [clip, new AmbientLoop(context, output, () => samples.load(clip))] as const)
    this.loops = Object.fromEntries(entries) as Record<AmbientClip, AmbientLoop>
    this.ice = new IceChimes(context, output)
    this.cave = new CaveAudio(context, output, samples, echoed)
    let buffer: AudioBuffer | undefined
    this.engine = new AmbientLoop(context, output, async () => buffer ??= rocketEngine(context))
  }

  stop() {
    this.engine.stop()
    this.cave.stop()
    for (const loop of Object.values(this.loops)) loop.stop()
  }

  sync(weather: WeatherFrame, space: AcousticSpace, world: string) {
    const mix = weatherMix(weather, space)
    if (space.thrust) this.engine.mix(space.thrust * (space.vacuum ? .16 : .38),
      space.vacuum ? 280 : 580 + space.thrust * 1_840)
    else this.engine.stop()
    for (const clip of ambientClips) this.loops[clip].mix(mix[clip].level, mix[clip].cutoff)
    this.ice.play(space.submerged || space.deep ? 0 : weather.sparkle * (space.covered ? .3 : 1))
    this.cave.sync(space.submerged ? undefined : space.cave)
    this.thunder(weather, space, world)
  }

  private thunder(weather: WeatherFrame, { submerged, deep, covered }: AcousticSpace, world: string) {
    if (weather.thunder === undefined) return
    const strike = world + ':' + weather.thunder
    if (strike === this.lastThunder) return
    this.lastThunder = strike
    const far = distantThunder(weather.thunder)
    this.event(far ? 'thunder-far' : 'thunder', { gain: (submerged ? .055 : deep ? .09 : covered ? .29 : .6) * (far ? .72 : 1),
      cutoff: submerged ? 240 : covered ? 580 : far ? 2_400 : 5_700, rate: .93 + Math.random() * .14 })
  }
}
