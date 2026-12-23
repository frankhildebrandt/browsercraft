import { smoothstep as smooth } from 'slop3.js/animation/interpolation'
import type { WeatherFrame } from '../world/weather'
import type { AmbientClip } from './sound/samples'
import type { AcousticSpace } from './weather-audio'

/** Target gain and low-pass cutoff in hertz of one ambient loop. */
export interface LoopMix { level: number; cutoff: number }

/**
 * Shares of the light, medium and heavy rain recordings at a rain strength. They always add up to one, so their
 * square roots crossfade the recordings at equal power.
 */
function rainShares(rain: number) {
  const light = 1 - smooth(.25, .5, rain)
  const heavy = smooth(.62, .92, rain)
  return { light, medium: Math.max(0, 1 - light - heavy), heavy }
}

/** How much of the open-air weather reaches the listener: muffled under a roof, a whisper in a cave, none in water. */
function openAir({ submerged, deep, covered }: AcousticSpace) {
  return submerged ? 0 : deep ? .045 : covered ? .2 : 1
}

/** Gain and filter of every ambient loop for the current weather and the listener's surroundings. */
export function weatherMix(weather: WeatherFrame, space: AcousticSpace): Record<AmbientClip, LoopMix> {
  const { submerged, covered, deep, shore, fire } = space
  const shelter = openAir(space)
  const { rain, wind, snow, ash } = weather
  const rush = submerged ? 0 : space.rush ?? 0
  const gusts = Math.min(1, wind * .72 + snow * .18 + ash * .16)
  const rainfall = smooth(0, .22, rain) * (.3 + .32 * rain)
  const shares = rainShares(rain)
  const rainCutoff = covered ? 720 : 3_900 + rain * 6_000
  const rainLayer = (share: number) => ({ level: rainfall * Math.sqrt(share) * shelter, cutoff: rainCutoff })
  const onRoof = covered && !deep && !submerged
  const muffled = covered || deep || submerged
  return {
    'rain-light': rainLayer(shares.light),
    rain: rainLayer(shares.medium),
    'rain-heavy': rainLayer(shares.heavy),
    'rain-roof': { level: onRoof ? smooth(0, .22, rain) * (.22 + .35 * rain) : 0, cutoff: 4_200 },
    hail: { level: Math.min(.6, weather.hail * .6) * (onRoof ? .7 : shelter), cutoff: muffled ? 2_400 : 7_000 },
    leaves: { level: weather.petals * .46 * shelter, cutoff: muffled ? 900 : 8_000 },
    chimes: { level: weather.glimmer * .36 * (submerged ? 0 : covered ? .5 : 1), cutoff: deep ? 1_600 : 9_000 },
    wind: { level: space.vacuum ? 0 : Math.max((.045 + gusts ** 1.45 * .52) * shelter, rush * .5),
      cutoff: Math.max(covered ? 480 : 940 + gusts * 3_600, rush * 4_200) },
    surf: { level: space.vacuum ? 0 : submerged ? .16 : shore * (.17 + Math.min(1, gusts + .4 * rain) * .28) * (covered ? .18 : 1),
      cutoff: submerged ? 290 : covered ? 760 : 3_600 + gusts * 3_800 },
    cave: { level: deep && !submerged ? .16 : 0, cutoff: 2_800 },
    fire: { level: submerged ? 0 : fire * .46, cutoff: covered ? 5_200 : 8_500 },
  }
}

/** Whether a thunder strike rolls in from far away; a golden-ratio sequence mixes near and far strikes evenly. */
export function distantThunder(strike: number) {
  return (strike * .6180339887) % 1 > .45
}
