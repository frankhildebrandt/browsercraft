import { blocks } from '../src/blocks/catalog'
import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import { CAVE_NETWORK_GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import type { IslandWidth } from '../src/world/island-size'
import { flowingLava, LAVA_STRENGTH } from '../src/world/lava-level'
import { RIVER_WATER } from '../src/world/water-level'
import { defineScene, type SceneRecipe } from '../tools/scenes/scene'
import type { SceneWorld } from '../tools/scenes/scene-world'

interface Place {
  readonly biome: IslandBiome
  readonly seed: string
  readonly width: IslandWidth
  /** Middle of the hall. */
  readonly center: Vec3
  readonly eye: Vec3
  readonly target: Vec3
  /** What the zone must show around the middle of its hall. */
  readonly shows: number
}

const places = {
  tropfstein: { biome: 'alpen', seed: 'Gipfel~normal', width: 768, center: [-144, 126, -4], eye: [-155.5, 122.6, -3.5], target: [-145.6, 124.1, -3.5], shows: RIVER_WATER },
  garten: { biome: 'kristallhochland', seed: 'a', width: 768, center: [0, -22, -8], eye: [4.5, -22.4, -15.5], target: [-0.5, -22.9, -6.9], shows: RIVER_WATER },
  pilz: { biome: 'nebelkrone', seed: 'a', width: 768, center: [26, -8, 27], eye: [30.5, -2.4, 23.5], target: [20.5, -2.9, 23.5], shows: Block.SporeLantern },
  kristall: { biome: 'kristallhochland', seed: 'a', width: 768, center: [-21, 39, -32], eye: [-12.5, 41.6, -19.5], target: [-21.1, 41.1, -24.5], shows: Block.LeyLight },
  frost: { biome: 'alpen', seed: 'Gipfel~normal', width: 768, center: [-34, 37, -143], eye: [-33.5, 39.6, -158.5], target: [-33.5, 41.1, -148.6], shows: Block.LitTidePrism },
  glut: { biome: 'kristallhochland', seed: 'a', width: 768, center: [186, -223, 25], eye: [178.5, -226.4, 37.5], target: [173.5, -226.9, 28.9], shows: flowingLava(LAVA_STRENGTH) },
  gebein: { biome: 'vulkan', seed: 'a', width: 768, center: [-16, -11, 143], eye: [-31.5, -11.4, 151.5], target: [-21.5, -11.9, 151.5], shows: Block.MoonIvory },
} as const satisfies Record<string, Place>

function count({ world }: SceneWorld, { center: [x, y, z], shows }: Place) {
  let found = 0
  for (let dy = -8; dy <= 18; dy++) for (let dz = -24; dz <= 24; dz++) for (let dx = -24; dx <= 24; dx++) {
    if (world.voxelAt(x + dx, y + dy, z + dz) === shows) found++
  }
  return found
}

/** Stand a few torches on the floor, as a visitor would. */
function light(scene: SceneWorld, [x, y, z]: Vec3) {
  for (let dz = -18; dz <= 18; dz += 9) for (let dx = -18; dx <= 18; dx += 9) {
    const at = (dy: number) => scene.world.voxelAt(x + dx, y + dy, z + dz)
    for (let dy = 2; dy > -8; dy--) if (at(dy) === Block.Air && blocks[at(dy - 1)]?.solid) {
      scene.write(x + dx, y + dy, z + dz, Block.Torch)
      break
    }
  }
}

/** Stand in the main cavern of every zone, below the island and inside its mountains. */
export default defineScene((parameters): SceneRecipe => {
  const name = parameters.choice('zone', 'kristall', ['tropfstein', 'garten', 'pilz', 'kristall', 'frost', 'glut', 'gebein'] as const)
  const place: Place = places[name]
  const { biome, width, center, eye, target } = place
  const cx = chunkOf(center[0]), cz = chunkOf(center[2])
  return {
    island: { seed: `${biome}:${place.seed}`, biome, width, shape: 'oval', generator: CAVE_NETWORK_GENERATOR_VERSION },
    chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    views: [{ name, eye, target, time: 125, weather: 'clear' }],
    expected: { gezeigt: true },
    build: scene => {
      const gezeigt = count(scene, place) > 0
      light(scene, center)
      return { gezeigt }
    },
  }
})
