/** The harp stands across local X; visitors walk along local Z through the arch under its sound box. */
export const DAIS = { radius: 13, top: 1 } as const

/** One point of a limb in the plane of the harp with its half-thickness there and its half-depth along Z. */
interface LimbPoint { readonly x: number; readonly y: number; readonly thick: number; readonly deep: number }
export type Limb = (t: number) => LimbPoint

const { sin, cos, PI } = Math

/** The fore pillar, bowed outwards. */
const pillar: Limb = t => ({ x: -9 - 2.4 * sin(PI * t), y: 1 + 28 * t, thick: 1.9 - .6 * t, deep: 2 - t })
/** Middle of the scroll in which the pillar ends, and the place of the lamp in it. */
export const SCROLL = { x: -14, y: 30 } as const
const scroll: Limb = t => {
  const angle = t * PI * 2.1 - .3, radius = 5.2 - 2.6 * t
  return { x: SCROLL.x + radius * cos(angle), y: SCROLL.y + radius * sin(angle), thick: 1.5 - .4 * t, deep: 1 }
}
/** The swung neck that holds the strings. */
const neck: Limb = t => ({ x: -9 + 19 * t, y: 28 - 11 * t - 2.6 * sin(PI * 2 * t), thick: 1.5 + .5 * sin(PI * t), deep: 1 })
/** The sound box, rising from the foot of the pillar to the shoulder. */
const soundBox: Limb = t => ({ x: -9 + 19 * t, y: 2 + 15 * t ** 1.3, thick: 1.8, deep: 2.6 - 1.2 * t })
/** The leg under the shoulder, which makes the sound box an arch. */
const leg: Limb = t => ({ x: 10 + 2.6 * sin(PI * t * .7), y: 17 - 16 * t, thick: 1.5 + .8 * t, deep: 1.4 + 1.2 * t })
/** The free wing beyond the shoulder. */
const wing: Limb = t => ({ x: 10 + 6 * t, y: 17 + 11 * t ** 1.6, thick: 2.2 - 1.7 * t, deep: 1.4 - t })

export const limbs = [pillar, scroll, leg, wing, soundBox, neck] as const

/** String columns with the heights of their first and last block between sound box and neck. */
export const strings = [-7, -5, -3, -1, 1, 3, 5, 7].map(x => {
  const t = (x + 9) / 19
  return { x, from: Math.round(soundBox(t).y + 2), to: Math.round(neck(t).y - 2) }
})
