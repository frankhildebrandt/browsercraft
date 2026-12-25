import type { LoopMix } from '../../weather-mix'
import type { CaveLoop } from './cave-loops'
import type { CaveSpace } from './cave-sense'
import type { CaveVoice } from './cave-voices'

/** Gain and filter of every loop. A small room brings its sources closer than a hall does. */
export function caveLoopMix({ size, depth, water, fall, lava }: CaveSpace): Record<CaveLoop, LoopMix> {
  return {
    cascade: { level: fall * .34, cutoff: 1_400 + fall * 8_600 },
    trickle: { level: Math.max(water * .13, .02 * (1 - lava)), cutoff: 2_200 + water * 6_000 },
    simmer: { level: lava * .5, cutoff: 500 + lava * 3_400 },
    draught: { level: .05 + size * .12 + depth * .04, cutoff: 700 + size * 1_300 },
  }
}

/** How many times a second each sound occurs on average. */
export function caveRates({ size, depth, water, fall, lava, ice }: CaveSpace): Record<CaveVoice, number> {
  const damp = (1 - lava) * (1 - ice * .6)
  return {
    drip: (.16 + Math.max(water, fall * .5) * .75) * damp,
    pebbles: .022 + size * .02,
    rumble: depth < .12 ? 0 : .006 + depth * .013,
    bats: size * .03 * (1 - lava) * (1 - depth * .7),
    crack: ice * .07,
    bubble: lava * .9,
    moan: size * .022,
  }
}

/** Level and lowest cutoff in hertz of a single occurrence before distance is added. */
export const voiceMix: Record<CaveVoice, { level: number; cutoff: number }> = {
  drip: { level: .3, cutoff: 5_200 }, pebbles: { level: .24, cutoff: 3_200 }, rumble: { level: .62, cutoff: 260 },
  bats: { level: .2, cutoff: 7_500 }, crack: { level: .26, cutoff: 4_200 }, bubble: { level: .34, cutoff: 1_100 }, moan: { level: .2, cutoff: 900 },
}
