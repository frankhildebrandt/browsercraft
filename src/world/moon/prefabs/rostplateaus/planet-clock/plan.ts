import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'

/** Radii of the round terrace and of the gear chamber below it. */
export const TERRACE = 16
export const CHAMBER = 9
/** The terrace floor, the chamber floor and the middle of the sun. */
export const FLOOR = 2
export const CELLAR = -8
export const SUN = 29

/** One body of the clock: how far out and how high its arm carries it. */
export interface Orbit { readonly reach: number; readonly height: number; readonly radius: number }

export const orbits = {
  cinder: { reach: 8, height: 8, radius: 2.5 },
  earth: { reach: 13, height: 15, radius: 4.3 },
  amber: { reach: 10, height: 20, radius: 3.2 },
  ringed: { reach: 14, height: 23, radius: 3.2 },
} as const satisfies Record<string, Orbit>
export type Planet = keyof typeof orbits
export const planets = Object.keys(orbits) as Planet[]

/** Bearings of the planets relative to the Earth, in radians. */
export const constellations = {
  Gegenschein: { cinder: -1.2, amber: 1.4, earth: 0, ringed: Math.PI },
  Dreieck: { cinder: Math.PI, amber: -2.2, earth: 0, ringed: 2 },
  Kreuz: { cinder: 1.6, amber: Math.PI, earth: 0, ringed: -1.7 },
} satisfies Record<string, Record<Planet, number>>

/** Arms, wheels and fittings of the movement. */
export interface Works { readonly arm: number; readonly wheel: number; readonly ring: number }

export const metals = {
  Kupfer: { arm: B.CopperPanel, wheel: B.BrassPanel, ring: B.GoldFiligree },
  Messing: { arm: B.BrassPanel, wheel: B.BeatenCopper, ring: B.BronzeMedallion },
  Grünspan: { arm: B.OxidizedCopper, wheel: B.BrassPanel, ring: B.OxidizedCopper },
} satisfies Record<string, Works>

/** Middle of a planet when its arm points towards `bearing`. */
export const seat = ({ reach, height }: Pick<Orbit, 'reach' | 'height'>, bearing: number): Vec3 =>
  [Math.round(Math.sin(bearing) * reach), height, Math.round(Math.cos(bearing) * reach)]
