import { stationSigns } from '../src/render/metro-station-signs'
import { chunkOf, METRO_COVERAGE_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { WAGON_LENGTHS } from '../src/world/metro/network'
import { sharedMetroDoor } from '../src/world/metro/shared-platform'
import { metroTimetable } from '../src/world/metro/timetable'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'GB3Z4US~reich', width: 10000, shape: 'archipelago', biome: 'alpen',
    generator: METRO_COVERAGE_GENERATOR_VERSION } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape, island.biome)
  const network = terrain.metro!.network
  const branch = network.stops.find(stop => stop.sharedPlatform && typeof stop.sharedEntrance === 'number')
  if (typeof branch?.sharedEntrance !== 'number') throw new Error('Der Archipel benötigt einen Umstieg mit gemeinsamem Eingang.')
  const stop = network.stops[branch.sharedEntrance], line = network.lines[stop.line]
  const signs = stationSigns(network).filter(sign => sign.line === stop.line && sign.title === stop.name)
  const entrance = signs.find(sign => sign.subtitle.includes('TREPPE'))!
  const platform = signs.find(sign => sign.direct)!
  const eye = ([x, y, z]: Vec3, yaw: number, distance: number, along: number, drop: number): Vec3 =>
    [x + Math.sin(yaw) * distance + Math.cos(yaw) * along, y - drop, z + Math.cos(yaw) * distance - Math.sin(yaw) * along]

  const timetable = metroTimetable(line)
  let time = timetable.arrival(0, stop.id, 0) + 1
  if (!sharedMetroDoor(stop, timetable.frame(0, time).returning)) time = timetable.arrival(0, stop.id, time + 5) + 1
  const { position: [wx, wy, wz], yaw } = timetable.frame(0, time)
  const screen: Vec3 = [wx - Math.sin(yaw) * (WAGON_LENGTHS[line.style] - .325), wy + 2.61,
    wz - Math.cos(yaw) * (WAGON_LENGTHS[line.style] - .325)]
  const from = (axis: 0 | 2) => Math.min(chunkOf(stop.entrance[axis]), chunkOf(platform.position[axis])) - 1
  const to = (axis: 0 | 2) => Math.max(chunkOf(stop.entrance[axis]), chunkOf(platform.position[axis])) + 1
  return {
    island, chunks: { x: [from(0), to(0)], z: [from(2), to(2)] },
    expected: { mittelbahnsteig: true, strasseneingaenge: 1 },
    build() { return { mittelbahnsteig: !!stop.sharedPlatform, strasseneingaenge: network.stops.filter(other =>
      other.interchange === stop.interchange && other.sharedEntrance === undefined).length } },
    views: [
      { name: 'eingang', eye: eye(entrance.position, entrance.yaw, 5.3, .7, 1.7), target: entrance.position, metro: true },
      { name: 'bahnsteig', eye: eye(platform.position, platform.yaw, 3, -1.3, 1.75),
        target: eye(platform.position, platform.yaw, 0, 0, .45),
        metro: true, weatherTime: time },
      { name: 'wagenmonitor', eye: eye(screen, yaw, 2.25, .12, .13), target: screen, metro: true, weatherTime: time },
    ],
  }
})
