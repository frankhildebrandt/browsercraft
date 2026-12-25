import { blocks } from '../src/blocks/catalog'
import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import { CAVE_NETWORK_GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import type { IslandWidth } from '../src/world/island-size'
import { isWater } from '../src/world/water-level'
import { defineScene, type SceneRecipe } from '../tools/scenes/scene'
import type { SceneWorld } from '../tools/scenes/scene-world'

interface Place {
  readonly biome: IslandBiome
  readonly seed: string
  readonly eye: Vec3
  readonly target: Vec3
  readonly reach: number
  readonly width: IslandWidth
  /** Torches show what a visitor would see by the light they carry. */
  readonly torches?: boolean
  /** Something the visitor must find around the target. */
  readonly holds: (block: number) => boolean
}

const lava = (block: number) => block === Block.Lava
const dripstone = (block: number) => block >= Block.Dripstone && block < Block.Dripstone + 5

const places = {
  spalte: { biome: 'wueste', seed: 'wueste:Karawane~normal', eye: [-50, 80, 58], target: [-22, 44, 47], reach: 3, width: 512, holds: block => block === Block.Air },
  tropfsteinhalle: { biome: 'alpen', seed: 'alpen:Gipfel~normal', eye: [34, -8.4, -14], target: [16, -9, 2], reach: 3, width: 768, torches: true, holds: dripstone },
  grottensee: { biome: 'regenwald', seed: 'regenwald:Farn~reich', eye: [145, -11.4, 20], target: [126, -15, 2], reach: 3, width: 768, torches: true, holds: isWater },
  lavasee: { biome: 'alpen', seed: 'alpen:Gipfel~normal', eye: [16, -158.4, -14], target: [-3, -163, -34], reach: 3, width: 768, torches: true, holds: lava },
  'blaues-loch': { biome: 'wueste', seed: 'wueste:Karawane~normal', eye: [51, 22, -139], target: [45, 0, -155], reach: 3, width: 512, holds: isWater },
} as const satisfies Record<string, Place>

function holdsAround({ world }: SceneWorld, { target, holds }: Place) {
  const [x, y, z] = target.map(Math.floor)
  for (let dy = -9; dy <= 9; dy++) for (let dz = -9; dz <= 9; dz++) for (let dx = -9; dx <= 9; dx++) {
    if (holds(world.voxelAt(x + dx, y + dy, z + dz))) return true
  }
  return false
}

/** Stand torches on the ground every few blocks around the target. */
function light(scene: SceneWorld, [x, y, z]: Vec3) {
  for (let dz = -24; dz <= 24; dz += 6) for (let dx = -24; dx <= 24; dx += 6) {
    const at = (dy: number) => scene.world.voxelAt(x + dx, y + dy, z + dz)
    for (let dy = 7; dy > -9; dy--) if (at(dy) === Block.Air && blocks[at(dy - 1)]?.solid) {
      scene.write(x + dx, y + dy, z + dz, Block.Torch)
      break
    }
  }
}

/** Look into the connected caves: a crack, a dripstone hall, a lake, a lava sea and a flooded shaft. */
export default defineScene((parameters): SceneRecipe => {
  const name = parameters.choice('ort', 'tropfsteinhalle', ['tropfsteinhalle', 'spalte', 'grottensee', 'lavasee', 'blaues-loch'] as const)
  const place: Place = places[name]
  const [cx, cz] = [chunkOf(place.target[0]), chunkOf(place.target[2])]
  return {
    island: { seed: place.seed, biome: place.biome, width: place.width, shape: 'oval', generator: CAVE_NETWORK_GENERATOR_VERSION },
    chunks: { x: [cx - place.reach, cx + place.reach], z: [cz - place.reach, cz + place.reach] },
    views: [{ name, eye: place.eye, target: place.target, time: 125, weather: 'clear' }],
    expected: { gefunden: true },
    build: scene => {
      if (place.torches) light(scene, place.target)
      return { gefunden: holdsAround(scene, place) }
    },
  }
})
