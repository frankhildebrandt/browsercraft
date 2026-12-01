import { architectureDirections } from '../../blocks/geometry'
import { Block } from '../block-ids'
import { chunkOf, columnKey, type Vec3 } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import { cablePoint, type CablewayRoute } from './route'
import { CablewayOverview } from './overview'
import { towerHead } from './tower-head'
import { cablewayYaw } from './service'
import { STATION_RADIUS, stampCablewayStation, stationTop } from './station-works'

interface Work { top: number; stamp(brush: VoxelBrush): void }
type Ground = (x: number, z: number) => number

/** Anchor the mast beside the cabin envelope and extend a steel crosshead over the carrying rope. */
function stampMast(brush: VoxelBrush, node: Vec3, yaw: number, top: number, ground: Ground) {
  const [cx, , cz] = node, sin = Math.sin(yaw), cos = Math.cos(yaw)
  for (let x = Math.max(brush.minX, Math.floor(cx) - 6); x <= Math.min(brush.maxX, Math.floor(cx) + 6); x++) {
    for (let z = Math.max(brush.minZ, Math.floor(cz) - 6); z <= Math.min(brush.maxZ, Math.floor(cz) + 6); z++) {
      const dx = x + .5 - cx, dz = z + .5 - cz, v = dx * cos - dz * sin, u = dx * sin + dz * cos
      if (Math.abs(u) > 1.55 || Math.abs(v + 3.55) > 1.5 && (Math.abs(u) > .76 || v < -4.4 || v > .55)) continue
      const base = ground(x, z)
      if (Math.abs(v + 3.55) <= 1.5) brush.fill([x, base, z], [x, base + 1, z], Block.GraniteAshlar)
      if (Math.abs(v + 3.55) <= .84 && Math.abs(u) <= .84 && base + 2 <= top) {
        brush.fill([x, base + 2, z], [x, top, z], Block.GraphiteClinker)
      }
      if (Math.abs(u) <= .76 && v >= -4.4 && v <= .55) brush.write(x, top + 1, z, Block.TinPlate)
    }
  }
}

export class CablewayWorks {
  private readonly paths = new Map<string, Vec3[]>()
  private readonly columns = new Map<string, Work[]>()

  constructor(private readonly lines: readonly CablewayRoute[], private readonly ground: Ground) {
    for (const route of lines) {
      for (const mountain of [false, true]) {
        const pos = mountain ? route.mountain : route.valley
        this.index(pos, STATION_RADIUS, { top: stationTop(route, mountain),
          stamp: brush => stampCablewayStation(brush, route, mountain, ground) })
      }
      for (let i = 1; i < route.nodes.length - 1; i++) {
        const node = route.nodes[i], top = towerHead(route, i)
        this.index(node, 6, { top: top + 1, stamp: brush => stampMast(brush, node, cablewayYaw(route), top, ground) })
      }
      for (const path of route.approaches ?? []) for (const [i, p] of path.entries()) {
        const [x, y, z] = p
        for (let cx = chunkOf(x - 6); cx <= chunkOf(x + 6); cx++) for (let cz = chunkOf(z - 6); cz <= chunkOf(z + 6); cz++) {
          const key = columnKey(cx, cz), paths = this.paths.get(key)
          if (paths) paths.push(p)
          else this.paths.set(key, [p])
        }
        const higher = [path[i + 1], path[i - 1]].find(n => n && n[1] === y + 1)
        const before = path[i - 1], after = path[i + 1]
        const turn = before && after && before[0] !== after[0] && before[2] !== after[2]
        const stair = higher ? architectureDirections.findIndex(([dx, dz]) => dx === higher[0] - x && dz === higher[2] - z) : -1
        this.index(p, 0, { top: y + 4, stamp: brush => {
          const base = ground(x, z)
          if (y > base) brush.fill([x, base + 1, z], [x, y, z], Block.GraniteAshlar)
          brush.fill([x, y + 1, z], [x, Math.max(y + 3, base + 1), z], Block.Air)
          brush.write(x, y, z, Block.CutStone)
          if (stair >= 0) brush.write(x, y + 1, z, turn ? Block.StoneHalf : Block.StoneStairs + stair)
        } })
      }
    }
  }

  private index([x, , z]: Vec3, radius: number, work: Work) {
    for (let cx = chunkOf(Math.floor(x) - radius); cx <= chunkOf(Math.floor(x) + radius); cx++) {
      for (let cz = chunkOf(Math.floor(z) - radius); cz <= chunkOf(Math.floor(z) + radius); cz++) {
        const key = columnKey(cx, cz), list = this.columns.get(key)
        if (list) list.push(work)
        else this.columns.set(key, [work])
      }
    }
  }

  topY(cx: number, cz: number) { return Math.max(0, ...(this.columns.get(columnKey(cx, cz)) ?? []).map(w => w.top)) }

  stamp(brush: VoxelBrush, cx: number, cz: number) {
    for (const work of this.columns.get(columnKey(cx, cz)) ?? []) work.stamp(brush)
  }

  *overview(): IterableIterator<[Vec3, number]> {
    for (const [key, works] of this.columns) {
      const [cx, cz] = key.split(',').map(Number)
      const brush = new CablewayOverview(cx, cz, this.ground)
      for (const work of works) work.stamp(brush)
      yield* brush.entries()
    }
  }

  reservesTree(x: number, z: number) {
    const path = this.paths.get(columnKey(chunkOf(x), chunkOf(z)))
    if (path?.some(p => Math.hypot(p[0] - x, p[2] - z) <= 6)) return true
    return this.lines.some(route => {
      const [ax, , az] = route.valley, [bx, , bz] = route.mountain, dx = bx - ax, dz = bz - az
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      if (Math.hypot(ax + t * dx - x, az + t * dz - z) > 11) return false
      return t === 0 || t === 1 || cablePoint(route, t)[1] < this.ground(x, z) + 26
    })
  }
}
