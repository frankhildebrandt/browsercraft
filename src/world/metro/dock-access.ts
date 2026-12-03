import { Block } from '../block-ids'
import { trailKey, type TrailCell, type TrailGround } from '../graded-trail'
import type { Vec3 } from '../grid'
import { METRO_WAYPOINT_GENERATOR_VERSION } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { Terrain } from '../terrain'
import { searchTrail } from '../trail-route-search'
import { gradeDockAccess } from './dock-grade'
import { SURFACE_PLATFORM_END, type MetroDockCell, type MetroStop } from './network'
import { metroWalkingLanding, type MetroWalkingEntrance } from './walking-access'

/** Join the dock's landward end to the open front of the station pavilion. */
export function planDockAccess(terrain: Terrain, hub: MetroWalkingEntrance, stops: readonly MetroStop[],
  clearTrack?: (x: number, z: number) => boolean) {
  const { entrance, axis } = hub
  const [x, y, z] = terrain.dock.trailHead
  const start: Vec3 = [x, y, z - 1]
  const [ex, , ez] = entrance.map(Math.floor)
  const stationEnd = hub.surface && hub.rail ? entrance[axis * 2] - hub.rail[axis * 2] : 0
  const end = metroWalkingLanding(hub)
  if (Math.hypot(x - end[0], z - end[2]) > 120) return
  const native = (px: number, pz: number) => {
    if (clearTrack && !clearTrack(px, pz)) return
    if (px === start[0] && pz === start[2]) return start[1]
    if (px === end[0] && pz === end[2]) return end[1]
    const along = axis === 0 ? px - ex : pz - ez
    const across = axis === 0 ? pz - ez : px - ex
    if (stationEnd && Math.abs(along + stationEnd) <= SURFACE_PLATFORM_END + 2 && Math.abs(across) <= 14) return
    if (pz >= z || terrain.edgeDistance(px, pz) < 2 || (!stationEnd && Math.abs(across) <= 6 && along >= -16 && along < 2) ||
      stops.some(other => other !== hub && Math.abs(px - other.entrance[0]) <= 9 && Math.abs(pz - other.entrance[2]) <= 9)) return
    const existing = terrain.dockTrailAt(px, pz)
    if (existing === null || existing?.work) return
    if (existing) return existing.at[1]
    const height = terrain.surface(px, pz)
    if (height < terrain.waterlineAt(px, pz) - 4 || [...terrain.nearbySurfacePrefabs(px, pz, 2)].some(
      prefab => px >= prefab.minX - 1 && px <= prefab.maxX + 1 && pz >= prefab.minZ - 1 && pz <= prefab.maxZ + 1)) return
    return height
  }
  const ground: TrailGround = (px, pz) => {
    const height = native(px, pz)
    if (height === undefined || height <= terrain.waterlineAt(px, pz)) return
    return [px, height, pz]
  }
  const valid = ({ at: [px, py, pz], stair }: TrailCell) => {
    const existing = terrain.dockTrailAt(px, pz)
    return !existing || existing.at[1] === py && existing.stair === stair
  }
  const connect = (from: Vec3) => {
    if (!ground(from[0], from[2])) return
    return searchTrail(from, end, ground, 8, { remaining: 130 }, { valid }) ??
      searchTrail(from, end, ground, 5, { remaining: 80 }, { valid }) ?? gradeDockAccess(from, end, axis, native, valid)
  }
  const paths = dockTrails(terrain, start).map(path => {
    if (!clearTrack) return path
    const crossing = path.findIndex(([x, , z]) => !clearTrack(x, z))
    return crossing < 0 ? path : path.slice(0, crossing)
  })
  const direct = terrain.version >= METRO_WAYPOINT_GENERATOR_VERSION ? paths.flatMap(path => {
    const distance = path.slice(0, 120).findIndex(at => at.join(',') === end.join(','))
    return distance > 0 ? [path.slice(0, distance + 1)] : []
  }).sort((a, b) => a.length - b.length)[0] : undefined
  const route = direct?.map(at => ({ at, reused: true as const })) ?? connect(start) ?? followDockTrail(terrain, end, connect, paths)
  if (!route) return
  const path = new Map<number, MetroDockCell>(route.map(cell => {
    const [px, , pz] = cell.at
    return [trailKey(px, pz), { ...cell, ...(terrain.dockTrailAt(px, pz) && { reused: true }) }]
  }))
  // Widen short legs while leaving the original graded centerline intact at corners.
  for (const [i, cell] of route.entries()) {
    if (direct) continue
    const [px, py, pz] = cell.at
    const [nx, , nz] = route[i + 1]?.at ?? route[i - 1].at
    for (const side of [-1, 1]) {
      const vx = px + (nz !== pz ? side : 0), vz = pz + (nx !== px ? side : 0)
      const native = ground(vx, vz)
      const key = trailKey(vx, vz)
      if (native && Math.abs(native[1] - py) <= 4 && !path.has(key) && terrain.dockTrailAt(vx, vz) === undefined) {
        path.set(key, { ...cell, at: [vx, py, vz], nativeY: native[1] })
      }
    }
  }
  const posts = [-1, 1].flatMap(side => {
    const offset = [2, 3, 4].find(n => terrain.dockTrailAt(x + side * n, start[2]) === undefined &&
      !path.has(trailKey(x + side * n, start[2])))
    return offset ? [x + side * offset] : []
  })
  return { path: [...path.values()], sign: start, posts }
}

function dockTrails(terrain: Terrain, start: Vec3) {
  return [...terrain.hikingTrails.map(trail => trail.dockApproach), ...terrain.accessRoutes.map(route => route.path)]
    .filter((path): path is readonly Vec3[] => !!path?.length && path[0].join(',') === start.join(','))
}

function followDockTrail(terrain: Terrain, end: Vec3, connect: (at: Vec3) => TrailCell[] | undefined,
  paths: readonly (readonly Vec3[])[]) {
  const tried = new Set<string>()
  for (const path of paths) {
    const junctions = path.slice(1, 45).flatMap((at, i) => {
      const cell = terrain.dockTrailAt(at[0], at[2])
      return cell && !cell.work && cell.stair === undefined ? [{ at, index: i + 1 }] : []
    }).sort((a, b) => Math.hypot(a.at[0] - end[0], a.at[2] - end[2]) - Math.hypot(b.at[0] - end[0], b.at[2] - end[2]))
    for (const { at, index } of junctions) {
      const key = at.join(',')
      if (tried.has(key)) continue
      tried.add(key)
      const route = connect(at)
      if (route) return [...path.slice(0, index).map(at => ({ at, reused: true as const })), ...route]
    }
  }
}

export function stampDockAccess(brush: VoxelBrush, cells: readonly MetroDockCell[]) {
  for (const { at: [x, y, z], stair, nativeY = y, reused } of cells) {
    if (reused) continue
    brush.fill([x, Math.min(y - 3, nativeY + 1), z], [x, y - 1, z], Block.Stone, block => block === Block.Air || block === Block.Water)
    brush.write(x, y, z, Block.SlateMosaic)
    brush.fill([x, y + 1, z], [x, y + (stair === undefined ? 3 : 4), z], Block.Air)
    if (stair !== undefined) brush.write(x, y + 1, z, stair)
  }
}

export function stampDockSign(brush: VoxelBrush, [x, y, z]: Vec3, posts: readonly number[]) {
  for (const post of posts) {
    brush.fill([post, y - 3, z], [post, y + 4, z], Block.SlateAshlar)
    brush.write(post, y + 5, z, Block.CopperLantern)
  }
  brush.fill([Math.min(x - 1, ...posts), y + 4, z], [Math.max(x + 1, ...posts), y + 4, z], Block.SlateAshlar)
}
