import type { BlockAudioProfile } from '../../blocks/block-audio'
import type { Vec3 } from '../../world/grid'
import type { World } from '../../world/world'
import type { SoundSurface } from './samples'
import type { GroundContact } from './surfaces'

export interface GroundWeather { wetness: number; snowCover: number }
type GroundReader = Pick<World, 'precipitationCeiling' | 'submerged'>
interface FootstepLayer { sample: SoundSurface; weight: number }
const dryWeather = { wetness: 0, snowCover: 0 }
const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const ramp = (value: number, low: number, high: number) => Math.max(0, Math.min(1, (value - low) / (high - low)))

export function groundWeather(world: GroundReader, position: Vec3, contact: GroundContact | undefined,
  weather: GroundWeather, profile: BlockAudioProfile): GroundWeather & { pooled: boolean } {
  const [x, y, z] = position
  const [bx, by, bz] = contact?.cell ?? [Math.floor(x), Math.floor(y - .035), Math.floor(z)]
  // Ceiling coordinates use whole voxels even for an exposed lower slab or stair.
  const sheltered = world.precipitationCeiling(bx, bz) > by + 1
  const exposed = sheltered ? dryWeather : weather
  const pooled = world.submerged(x, y + .025, z)
  const shore = profile.absorbsShoreWater &&
    neighbors.some(([dx, dz]) => world.submerged(bx + dx + .5, y - .2, bz + dz + .5))
  return { pooled, wetness: shore ? Math.max(exposed.wetness, .58) : exposed.wetness, snowCover: exposed.snowCover }
}

export function footstepLayers(profile: BlockAudioProfile, { pooled, wetness, snowCover }: GroundWeather & { pooled: boolean }): FootstepLayer[] {
  const { material, wet, wetBase = 0 } = profile
  if (material === 'water') return [{ sample: 'water', weight: 1 }]
  if (pooled) return [{ sample: 'puddle', weight: .77 }, { sample: material, weight: .23 }]
  const moisture = wet ? ramp(wetness, .13, .49) : 0
  const coat = material === 'snow' ? 0 : ramp(snowCover, .14, .71)
  if (coat > .05) {
    const base = wet && moisture > .5 && wetBase < .5 ? wet : material
    return [
      { sample: wetness > .32 ? 'slush' : 'snow', weight: coat },
      { sample: base, weight: 1 - coat },
    ]
  }
  if (wet && moisture > .05) {
    const blend = moisture * (1 - wetBase)
    return [{ sample: material, weight: 1 - blend }, { sample: wet, weight: blend }]
  }
  return [{ sample: material, weight: 1 }]
}
