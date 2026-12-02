import { isSolid } from '../src/blocks/catalog'
import { cablewayOffset, cablewayYaw, type CablewayRoute } from '../src/world/cableway/route'
import { CABLEWAY_TURN_LEAD, CABLEWAY_TURN_RADIUS } from '../src/world/cableway/rope-loop'
import { CABLEWAY_CARS, CABLEWAY_DWELL, cablewayFrame, cablewayPlatform, cablewayTimetable } from '../src/world/cableway/service'
import { stationTop } from '../src/world/cableway/station-works'
import { GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Find the passing cabins closest to the summit for the opposite-direction view. */
function passingCabins(route: CablewayRoute) {
  const { mountainArrival } = cablewayTimetable(route)
  let best: { uphill: Vec3; downhill: Vec3; time: number; score: number } | undefined
  for (let time = CABLEWAY_DWELL; time < mountainArrival; time += .1) {
    const uphill = cablewayFrame(route, time)
    for (const car of CABLEWAY_CARS.slice(1)) {
      const downhill = cablewayFrame(route, time, car)
      if (!downhill.descending || downhill.station || downhill.progress === undefined) continue
      const progress = uphill.progress!
      const score = Math.abs(progress - downhill.progress) + (1 - progress) / 5
      if (!best || score < best.score) best = { uphill: uphill.position, downhill: downhill.position, time, score }
    }
  }
  if (!best) throw new Error('Keine Begegnung auf der Gipfelseilbahn gefunden.')
  return best
}

export default defineScene(parameters => {
  const biome = parameters.choice('gebiet', 'alpen', ['alpen', 'kreidebruch'] as const)
  const island = biome === 'alpen'
    ? { seed: 'Hochgrat~wild', generator: GENERATOR_VERSION, width: 1024, shape: 'oval', biome } as const
    : { seed: 'Bergbogen~wild', generator: GENERATOR_VERSION, width: 3072, shape: 'archipelago', biome } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome)
  const routes = terrain.cableways
  const paint = Math.floor(routes[0].mountain[0]) + Math.floor(routes[0].valley[2])
  const route = routes.find(line => ((paint + line.id) % 2 !== 0) === (biome === 'alpen')) ?? routes[0]
  const station = route.mountain, yaw = cablewayYaw(route)
  const distanceFromGround = ([x, y, z]: Vec3, height: number): Vec3 =>
    [x, Math.max(y + height, terrain.surface(Math.floor(x), Math.floor(z)) + 2.8), z]
  const { mountainArrival } = cablewayTimetable(route)
  const eye = distanceFromGround(cablewayOffset(station, yaw, 9.5, -17), 5)
  const target = cablewayOffset([station[0], (station[1] + stationTop(route, true)) / 2, station[2]], yaw, -2.2, -1.5)
  const wheelEye = cablewayOffset([station[0], station[1] + 3.25, station[2]], yaw, 3.2, -3.1)
  const wheelTarget = cablewayOffset([station[0], station[1] + 3.6, station[2]], yaw, -CABLEWAY_TURN_RADIUS, CABLEWAY_TURN_LEAD + .6)
  const passing = passingCabins(route)
  const between: Vec3 = [
    (passing.uphill[0] + passing.downhill[0]) / 2,
    (passing.uphill[1] + passing.downhill[1]) / 2,
    (passing.uphill[2] + passing.downhill[2]) / 2,
  ]
  const crossingEye = distanceFromGround(cablewayOffset(between, yaw, 12, -9), 7)
  const [cx, cz] = [chunkOf(station[0]), chunkOf(station[2])]
  const [px, pz] = [chunkOf(between[0]), chunkOf(between[2])]
  return {
    island, lod: 'standard', detailDistance: 12,
    chunks: { x: [Math.min(cx - 2, px - 2), Math.max(cx + 2, px + 2)], z: [Math.min(cz - 2, pz - 2), Math.max(cz + 2, pz + 2)] },
    expected: { aufBeidenSeilen: true, bergstation: true },
    build({ world }) {
      const door = cablewayPlatform(route, 'mountain')
      const deck = world.read(Math.floor(door[0]), door[1] - 1, Math.floor(door[2]))
      return { aufBeidenSeilen: [passing.uphill, passing.downhill].every(([x, y, z]) => y > terrain.surface(Math.floor(x), Math.floor(z))),
        bergstation: isSolid(deck), gipfel: route.name, talhoehe: route.valley[1], berghoehe: station[1] }
    },
    views: [
      { name: 'bergstation', eye, target, time: 114, weather: 'clear', cableways: true, weatherTime: mountainArrival + 1 },
      { name: 'begegnung', eye: crossingEye, target: [between[0], between[1] + 2.5, between[2]],
        time: 114, weather: 'clear', cableways: true, weatherTime: passing.time },
      { name: 'umlenkung', eye: wheelEye, target: wheelTarget, time: 114, weather: 'clear', cableways: true,
        weatherTime: mountainArrival + CABLEWAY_DWELL + 3.3 },
    ],
  }
})
