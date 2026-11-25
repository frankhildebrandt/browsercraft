import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { metroStairs, stairCell } from '../src/world/metro/stairs'
import { metroTimetable } from '../src/world/metro/timetable'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'suedsee:Kiesel', width: 256, shape: 'wild' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const { lines: [line], stops } = terrain.metro!.network
  const stop = stops.find(site => site.hub)!
  const [x, y, z] = stop.rail, [ex, ey, ez] = stop.entrance
  const cx = chunkOf(x), cz = chunkOf(z)
  const timetable = metroTimetable(line)
  const time = timetable.arrival(0, stop.id, 0) + 1
  const next = timetable.arrival(0, stop.id, time + 5) + 1
  const inbound = timetable.frame(0, time).returning ? time : next
  const outbound = inbound === time ? next : time
  const camera = ([rx, ry, rz]: Vec3, across: number): Vec3 =>
    stop.axis === 0 ? [rx - 4, ry + 2.65, rz + across * stop.side] : [rx + across * stop.side, ry + 2.65, rz - 4]
  const street: Vec3 = stop.axis === 0 ? [ex + 5, ey + 3, ez] : [ex, ey + 3, ez + 5]
  const { low, high } = metroStairs(stop).rows[0]
  const lane = (low + high) / 2
  const stairs = (u: number, height: number): Vec3 => {
    const [px, py, pz] = stairCell(stop, u, height, lane)
    return [px + .5, py, pz + .5]
  }
  const opposite = stop.oppositeRail!
  const [dx, dy, dz] = stop.dockAccess ?? terrain.dock.trailHead
  const [px, py, pz] = stop.platform
  const platformEye: Vec3 = [px - (stop.axis === 0 ? 13 : 0), py + 1.65, pz - (stop.axis === 1 ? 13 : 0)]
  const { position: [wx, wy, wz], yaw } = timetable.frame(0, outbound)
  const wagonEye: Vec3 = [wx + Math.sin(yaw) * 1.15, wy + 2.61, wz + Math.cos(yaw) * 1.15]
  const wagonTarget: Vec3 = [wx - Math.sin(yaw) * 2.7, wy + 2.61, wz - Math.cos(yaw) * 2.7]
  return {
    island,
    chunks: { x: [cx - 2, cx + 2], z: [cz - 2, cz + 2] },
    views: [
      { name: 'landgang', eye: [dx + .5, dy + 2.65, dz + 5.5], target: [dx + .5, dy + 3, dz], metro: true },
      { name: 'zugang', eye: street, target: [ex, ey + 1.5, ez], metro: true },
      { name: 'treppe', eye: stairs(6, ey + 1.6), target: stairs(0, ey - 3), metro: true },
      { name: 'bahnsteig', eye: platformEye, target: [px, py + 1.25, pz], metro: true, weatherTime: outbound },
      { name: 'wagenmonitor', eye: wagonEye, target: wagonTarget, metro: true, weatherTime: outbound },
      { name: 'gleis-1', eye: camera(stop.rail, 2.3), target: [x, y + 1.9, z], metro: true, weatherTime: outbound },
      { name: 'gleis-2', eye: camera(opposite, -2.3), target: [opposite[0], opposite[1] + 1.9, opposite[2]], metro: true, weatherTime: inbound },
    ],
  }
})
