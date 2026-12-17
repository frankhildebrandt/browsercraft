import { stationSigns } from '../src/render/metro-station-signs'
import { chunkOf, METRO_INTERCHANGE_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { metroStairs, metroTransferLevel } from '../src/world/metro/stairs'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Check both directions before the two staggered branches at the U1 landing in Smaragdtal. */
export default defineScene(() => {
  const island = { seed: 'smaragdtal:Station strip~normal', width: 6144, shape: 'strip', biome: 'smaragdtal',
    generator: METRO_INTERCHANGE_GENERATOR_VERSION } as const
  const network = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome).metro!.network
  const main = network.stops[0], level = metroTransferLevel(main)
  const [x, z] = metroStairs(main).port!
  const at = (dx: number, dz: number, eye = 1.62): Vec3 => [x + dx + .5, level + eye, z + dz + .5]
  return {
    island, chunks: { x: [chunkOf(x) - 2, chunkOf(x) + 2], z: [chunkOf(z) - 1, chunkOf(z) + 2] },
    expected: { vonU1: '← U2 · → U3', vonU2: '← U3 · → U1' },
    build() {
      const signs = stationSigns(network)
      const labels = ([px, , pz]: Vec3) => signs.find(s => s.branches && s.position[0] === px && s.position[2] === pz)
        ?.branches?.map(b => `${b.arrow} U${b.line + 1}`).join(' · ') ?? ''
      return { vonU1: labels(at(0, 3)), vonU2: labels(at(-2.25, 2)) }
    },
    views: [
      { name: 'absatz', eye: at(0, 7), target: at(0, 2, 1.78), metro: true },
      { name: 'gabelung', eye: at(-5, 2), target: at(0, 2), metro: true },
    ],
  }
})
