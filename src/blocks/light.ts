import type { Vec3 } from '../world/grid'

export const lightKinds = ['torch', 'campfire', 'burning', 'glow', 'bloom', 'spore'] as const

export interface DistantGlow { readonly color: Vec3; readonly core: Vec3 }
type LightParticles = { readonly color: Vec3 } & (
  { readonly motion?: 'mist' } | { readonly motion: 'trail'; readonly heading: number }
)

export interface LightEmission {
  readonly kind: typeof lightKinds[number]
  readonly color: number
  readonly reach: number
  readonly power: number
  readonly height: number
  readonly flicker?: boolean
  readonly windGain?: number
  readonly particles?: LightParticles
  readonly surfaceOffset?: number
  readonly flameOffset?: number
  readonly tintSurface?: boolean
  readonly distant: DistantGlow
}

export const fireGlow: DistantGlow = { color: [1, .35, .09], core: [3.1, 2.3, 1.36] }

/** Default light for combustible blocks while they are on fire. */
export const burningLight: LightEmission = {
  kind: 'burning', color: 0xff8b37, reach: 24, power: 22, height: 1.38, flicker: true, distant: fireGlow,
}

/** Lava lights its surroundings only through the light field. It has no lamp, sparks or distant point of its own. */
export const lavaLight: LightEmission = {
  kind: 'glow', color: 0xff8f3c, reach: 24, power: 16, height: 1, distant: fireGlow,
}
