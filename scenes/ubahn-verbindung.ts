import { stationSigns } from '../src/render/metro-station-signs'
import { METRO_INTERCHANGE_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { metroTransferLevel } from '../src/world/metro/stairs'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Follow the pedestrian passage from the public stair to the east-west line at Nordhöhe. */
export default defineScene(() => {
  const island = { seed: 'urban:Kiesel', width: 3072, shape: 'wild', biome: 'urban',
    generator: METRO_INTERCHANGE_GENERATOR_VERSION } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome)
  const network = terrain.metro!.network
  const main = network.stops.find(s => s.line === 0 && s.name === 'Nordhöhe')!
  const branch = network.stops.find(s => s.line === 1 && s.interchange === main.interchange)!
  const level = metroTransferLevel(main)
  const eye = (x: number, z: number, height = 1.62): Vec3 => [x + .5, level + height, z + .5]
  return {
    island, chunks: { x: [-4, 1], z: [-7, -4] },
    expected: { eingang: true, anschluss: true },
    build() {
      const signs = stationSigns(network).filter(s => s.line === branch.line && s.position[1] > level &&
        s.position[1] < level + 3 && s.position[0] > -40 && s.position[0] < 10)
      return { eingang: branch.sharedEntrance === main.id, anschluss: ['Umstieg', 'Gleise 1 und 2'].every(
        title => signs.some(s => s.title === title)) }
    },
    views: [
      { name: 'abzweig', eye: eye(2, -83), target: eye(2, -76, 1.95), metro: true },
      { name: 'gang', eye: eye(-16, -76), target: eye(-25, -76), metro: true },
      { name: 'gleise', eye: eye(-26, -88), target: eye(-30, -88, 2.1), metro: true },
    ],
  }
})
