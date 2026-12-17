import { stationSigns } from '../src/render/metro-station-signs'
import { chunkOf, METRO_INTERCHANGE_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { platformStair } from '../src/world/metro/platform-stair'
import { metroTimetable } from '../src/world/metro/timetable'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Follow a passenger through the northern crossing, with the return train waiting on the far side. */
export default defineScene(() => {
  const island = { seed: 'urban:Kiesel', width: 3072, shape: 'wild', biome: 'urban',
    generator: METRO_INTERCHANGE_GENERATOR_VERSION } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome)
  const network = terrain.metro!.network
  const upper = network.stops.find(s => s.line === 0 && s.platformStair !== undefined && s.platform[2] < 0)!
  const lower = network.stops[upper.platformStair!]
  const { cell } = platformStair(upper, lower)
  function at(u: number, y: number, v: number): Vec3 {
    const [x, , z] = cell(u, y, v)
    return [x + .5, y, z + .5]
  }
  const top = upper.platform[1], bottom = lower.platform[1]
  const timetable = metroTimetable(network.lines[lower.line])
  const weatherTime = timetable.arrival(timetable.cars - 1, lower.id, 0) + 1
  const [x, , z] = lower.platform.map(chunkOf)
  return {
    island, chunks: { x: [x - 2, x + 2], z: [z - 3, z + 2] },
    expected: { kreuzung: true, hoehenunterschied: 28, wegweiser: true },
    build() {
      const signs = stationSigns(network).filter(s => s.title === 'Umstieg' && Math.abs(s.position[2] - lower.platform[2]) < 9)
      return { kreuzung: upper.interchange === lower.interchange && lower.platformStair === upper.id,
        hoehenunterschied: top - bottom, wegweiser: [upper, lower].every(stop => signs.some(s => s.line === stop.line)) }
    },
    views: [
      { name: 'abgang', eye: at(10, top + 1.65, -1), target: at(2, top + 1.2, -2), metro: true },
      { name: 'treppe', eye: at(4, bottom + 1.65, 2), target: at(-2, bottom + 5.3, 2), metro: true },
      { name: 'umstieg', eye: at(3, bottom + 1.65, 11), target: at(2, bottom + 1.85, 4), metro: true, weatherTime },
      { name: 'durchgang', eye: at(4, bottom + 1.65, -2), target: at(-6, bottom + 1.8, -2), metro: true, weatherTime },
      { name: 'anschluss', eye: at(-1, bottom + 1.65, 13), target: at(-6, bottom + 1.9, 3), metro: true, weatherTime },
    ],
  }
})
