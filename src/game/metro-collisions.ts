import { orientedOverlap, pathClear } from 'slop3.js/physics/obstacles'
import type { BlockReader, Vec3 } from '../world/grid'
import { WAGON_HALF_WIDTH, WAGON_LENGTHS, metroWagonGap, metroWagons } from '../world/metro/network'
import type { MetroNetwork, MetroStop } from '../world/metro/network'
import { metroTimetable } from '../world/metro/timetable'
import type { MetroFrame } from '../world/metro/timetable'
import { sharedMetroDoor } from '../world/metro/shared-platform'
import { bodyBounds, bodyClear } from './player'

export function metroDoorSide(stop: MetroStop, frame: MetroFrame) {
  const [x, , z] = frame.position
  const [px, , pz] = stop.platform
  return Math.sign((px - x) * Math.cos(frame.yaw) - (pz - z) * Math.sin(frame.yaw))
}

/** Prefer the transfer island unless the passenger is looking at the regular platform. */
export function metroExitSides(stop: MetroStop, frame: MetroFrame, yaw: number) {
  if (!sharedMetroDoor(stop, frame.returning)) return [2.14]
  const facing = -Math.sin(yaw - frame.yaw) * metroDoorSide(stop, frame)
  return facing > .3 ? [2.14, -2.14] : [-2.14, 2.14]
}

export function metroDoor(frame: MetroFrame, stop: MetroStop, across = 2.14, along = 0): Vec3 {
  const [x, y, z] = frame.position
  const cos = Math.cos(frame.yaw), sin = Math.sin(frame.yaw)
  const side = across * metroDoorSide(stop, frame)
  return [x + cos * side - sin * along, y + 1, z - sin * side - cos * along]
}

export function metroDoorOffset(position: Vec3, stop: MetroStop, returning = false, wagonPosition?: Vec3) {
  const [x, y, z] = wagonPosition ?? (returning ? stop.oppositeRail : stop.rail) ?? stop.rail
  const [px, py, pz] = position
  const along = stop.axis === 0 ? px - x : pz - z
  const across = (stop.axis === 0 ? pz - z : px - x) * stop.side * (returning ? -1 : 1)
  if (Math.abs(py - y - 1) > .4 || Math.abs(along) > 1.12 || Math.abs(across) < 1.56 || Math.abs(across) > 2.95) return
  if (across > 0 || sharedMetroDoor(stop, returning)) return Math.sign(across) * 2.14
}

export function nearMetroDoor(position: Vec3, stop: MetroStop, returning = false, line?: MetroNetwork['lines'][number]) {
  const rail = (returning ? stop.oppositeRail : stop.rail) ?? stop.rail
  if (!line?.threeWagons) return metroDoorOffset(position, stop, returning) !== undefined
  return metroWagons(line).some(wagon => {
    const at: Vec3 = [...rail]
    at[stop.axis * 2] += wagon * metroWagonGap(line.style)
    return metroDoorOffset(position, stop, returning, at) !== undefined
  })
}

/** Check each section of the walk through the doorway using the same body clearance as normal movement. */
export function metroPathClear(read: BlockReader, ...points: Vec3[]) {
  return pathClear(points, .15, p => bodyClear(p, read))
}

export function vehicleOverlaps(center: Vec3, yaw: number, width: number, halfLength: number,
  bottom: number, roof: number, position: Vec3) {
  return orientedOverlap(center, yaw, width, halfLength, bottom, roof, position, bodyBounds(position))
}

function wagonContains(frame: MetroFrame, halfLength: number, position: Vec3) {
  return vehicleOverlaps(frame.position, frame.yaw, WAGON_HALF_WIDTH, halfLength, .15, 3.36, position)
}

/** Cache nearby wagons once per movement step and allow escape from a wagon that already overlaps the player. */
export function metroObstacle(network: MetroNetwork | undefined, origin: Vec3, time: number) {
  const nearby: { frame: MetroFrame; length: number }[] = []
  for (const line of network?.lines ?? []) {
    if (!line.crossings && !line.surface && !line.mountain && !line.transferRises && !line.profile && !line.surfaceStations &&
      Math.abs(origin[1] - line.height) > 7) continue
    const table = metroTimetable(line)
    const length = WAGON_LENGTHS[line.style] + .1
    for (let car = 0; car < table.cars; car++) for (const wagon of metroWagons(line)) {
      const frame = table.frame(car, time, wagon)
      if (Math.abs(origin[1] - frame.position[1]) < 7 && Math.hypot(origin[0] - frame.position[0], origin[2] - frame.position[2]) < 7 &&
        !wagonContains(frame, length, origin)) nearby.push({ frame, length })
    }
  }
  if (nearby.length) return (candidate: Vec3) => nearby.some(({ frame, length }) => wagonContains(frame, length, candidate))
}
