import { isSolid } from '../src/blocks/catalog'
import { cablewayFrame, cablewayPlatform, cablewayRunningTime, cablewayYaw, CABLEWAY_DWELL } from '../src/world/cableway/service'
import { stationTop } from '../src/world/cableway/station-works'
import { CABLEWAY_GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = parameters.choice('gebiet', 'alpen', ['alpen', 'kreidebruch'] as const)
  const island = biome === 'alpen'
    ? { seed: 'Hochgrat~wild', generator: CABLEWAY_GENERATOR_VERSION, width: 1024, shape: 'oval', biome } as const
    : { seed: 'Bergbogen~wild', generator: CABLEWAY_GENERATOR_VERSION, width: 3072, shape: 'archipelago', biome } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome)
  const routes = terrain.cableways
  const paint = Math.floor(routes[0].mountain[0]) + Math.floor(routes[0].valley[2])
  const route = routes.find(line => ((paint + line.id) % 2 !== 0) === (biome === 'alpen')) ?? routes[0]
  const station = route.mountain, yaw = cablewayYaw(route)
  const at = (u: number, v: number): [number, number] => [station[0] + Math.sin(yaw) * u + Math.cos(yaw) * v,
    station[2] + Math.cos(yaw) * u - Math.sin(yaw) * v]
  const run = cablewayRunningTime(route)
  const time = CABLEWAY_DWELL + run - 3.15
  const [x, y, z] = cablewayFrame(route, time).position
  const [ex, ez] = at(-16, 20)
  const eye: Vec3 = [ex, Math.max(station[1] + 4, terrain.surface(Math.floor(ex), Math.floor(ez)) + 2.6), ez]
  const target: Vec3 = [x * .56 + station[0] * .44, (y + 1.5 + stationTop(route, true)) / 2, z * .56 + station[2] * .44]
  const approachTime = Math.max(CABLEWAY_DWELL, time - 5)
  const cabin = cablewayFrame(route, approachTime).position
  const viewpoint = (side: number): Vec3 => {
    const px = cabin[0] + side * 6.4 * Math.cos(yaw) - 5 * Math.sin(yaw)
    const pz = cabin[2] - side * 6.4 * Math.sin(yaw) - 5 * Math.cos(yaw)
    return [px, Math.max(cabin[1] + 1.7, terrain.surface(Math.floor(px), Math.floor(pz)) + 2.2), pz]
  }
  const cabinEye = [viewpoint(1), viewpoint(-1)].sort((a, b) => a[1] - b[1])[0]
  const [cx, cz] = [chunkOf(station[0]), chunkOf(station[2])]
  const radius = biome === 'alpen' ? 3 : 6
  return {
    island, lod: 'standard', detailDistance: 12, chunks: { x: [cx - radius, cx + radius], z: [cz - radius, cz + radius] },
    expected: { aufDemSeil: true, bergstation: true },
    build({ world }) {
      const door = cablewayPlatform(route, 'mountain')
      const deck = world.read(Math.floor(door[0]), door[1] - 1, Math.floor(door[2]))
      return { aufDemSeil: y > terrain.surface(Math.floor(x), Math.floor(z)), bergstation: isSolid(deck),
        gipfel: route.name, talhoehe: route.valley[1], berghoehe: station[1] }
    },
    views: [
      { name: 'bergstation', eye, target, time: 114, weather: 'clear', cableways: true, weatherTime: time },
      { name: 'bergfahrt', eye: cabinEye, target: [cabin[0], cabin[1] + 1.65, cabin[2]],
        time: 114, weather: 'clear', cableways: true, weatherTime: approachTime },
    ],
  }
})
