import type { WeatherFrame } from '../world/weather'
import { AmbientLoop } from './sound/ambient-loop'
import type { Mix, SampleBank } from './sound/sample-bank'
import { ambientClips, type AmbientClip, type Clip } from './sound/samples'

export interface AcousticSpace {
  covered: boolean
  deep: boolean
  submerged: boolean
  shore: number
  fire: number
}

export class WeatherAudio {
  private readonly loops: Record<AmbientClip, AmbientLoop>
  private lastThunder?: string

  constructor(context: AudioContext, output: AudioNode, samples: SampleBank,
    private readonly event: (clip: Clip, mix: Mix) => void) {
    const entries = ambientClips.map(clip => [clip, new AmbientLoop(context, output, samples, clip)] as const)
    this.loops = Object.fromEntries(entries) as Record<AmbientClip, AmbientLoop>
  }

  stop() { for (const loop of Object.values(this.loops)) loop.stop() }

  sync(weather: WeatherFrame, space: AcousticSpace, world: string) {
    const { submerged, covered, deep, shore, fire } = space
    const shelter = submerged ? 0 : deep ? .045 : covered ? .23 : 1
    const { rain, wind, snow, ash } = weather
    const strength = Math.min(1, wind * .72 + snow * .18 + ash * .16)
    this.loops.rain.mix(Math.min(.62, rain * .53) * shelter, covered ? 720 : 3_900 + rain * 6_000)
    this.loops.wind.mix((.045 + strength ** 1.45 * .52) * shelter, covered ? 480 : 940 + strength * 3_600)
    this.loops.surf.mix(submerged ? .16 : shore * (.17 + Math.min(1, strength + .4 * rain) * .28) * (covered ? .18 : 1),
      submerged ? 290 : covered ? 760 : 3_600 + strength * 3_800)
    this.loops.cave.mix(deep && !submerged ? .16 : 0, 2_800)
    this.loops.fire.mix(submerged ? 0 : fire * .46, covered ? 5_200 : 8_500)
    if (weather.thunder === undefined) return
    const strike = world + ':' + weather.thunder
    if (strike === this.lastThunder) return
    this.lastThunder = strike
    this.event('thunder', { gain: submerged ? .065 : deep ? .11 : covered ? .35 : .72,
      cutoff: submerged ? 240 : covered ? 580 : 5_700, rate: .93 + Math.random() * .14 })
  }
}
