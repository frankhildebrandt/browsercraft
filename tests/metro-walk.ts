import { expect } from 'vitest'
import { bodyClear, PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { chunkOf, localOf, type BlockReader, type Vec3 } from '../src/world/grid'
import type { Terrain } from '../src/world/terrain'
import { columnVoxel } from '../src/world/column-voxels'
import type { MetroStop } from '../src/world/metro/network'
import { metroStairs, metroTransferLevel, stairCell } from '../src/world/metro/stairs'

/** Follow the short flights between crossing tracks without going up to the street concourse. */
export function platformSteps(upper: MetroStop, lower: MetroStop) {
  const axis = upper.axis * 2, sign = Math.sign(upper.platform[axis] - lower.platform[axis]) || 1
  const point = (along: number, across: number, y: number): Vec3 => {
    const position: Vec3 = [...lower.platform]
    position[axis] += along * sign
    position[2 - axis] += across
    position[1] = y
    return position
  }
  const path = [point(5, -2, upper.platform[1])]
  let direction = 1
  for (let y = upper.platform[1]; y > lower.platform[1]; y -= 7) {
    path.push(point(4 * direction, -2 * direction, y))
    for (let i = 1; i <= 7; i++) path.push(point((4 - i) * direction, -2 * direction, y - i))
    path.push(point(-4 * direction, -2 * direction, y - 7))
    direction = -direction
  }
  path.push(point(5, 2, lower.platform[1]))
  return path
}

/** Drive the same player movement as the game from tread to tread, including switchback turns. */
export function walkStairs(read: BlockReader, stop: MetroStop, up: boolean) {
  const { rows, bottom, port } = metroStairs(stop)
  const shared = stop.sharedEntrance !== undefined
  const top: Vec3 = shared ? [port![0] + .5, metroTransferLevel(stop), port![1] + .5] : stop.entrance
  const way: Vec3[] = [top]
  const flights = stop.straightStairs ? [...rows].reverse() : rows.filter(({ u }) => u >= -4 && u <= 5)
  let lane = (flights[0].low + flights[0].high) / 2
  const append = (u: number, y: number, v: number) => {
    const [x, , z] = stairCell(stop, u, y, v)
    way.push([x + .5, y, z + .5])
  }
  const landing = stop.straightStairs ? flights[0].u + 2 : 6
  if (!shared || !stop.straightStairs) append(landing, top[1], 2)
  if (!shared) {
    append(landing, top[1], lane)
    append(landing - 1, top[1], lane)
  }
  for (const [index, row] of flights.entries()) {
    append(row.u, row.y + 1, lane)
    const next = flights[index + 1]
    if (!next) continue
    const nextLane = (next.low + next.high) / 2
    if (row.high - row.low > 2) {
      append(row.u, row.y + 1, nextLane)
      lane = nextLane
    }
  }
  if (stop.straightStairs) append(5, bottom[1], 0)
  if (up) way.reverse()
  expect(Math.abs(walk(read, way)[1] - (up ? top : bottom)[1])).toBeLessThan(.2)
}

export function walk(read: BlockReader, way: Vec3[]) {
  const player = new PlayerController({ position: [...way[0]], yaw: 0, pitch: 0 }, read)
  for (const [x, , z] of way.slice(1)) {
    let remaining = 25 + Math.ceil(Math.hypot(x - player.pose.position[0], z - player.pose.position[2]) * 15)
    while (Math.hypot(x - player.pose.position[0], z - player.pose.position[2]) > .11 && remaining-- > 0) {
      player.pose.yaw = Math.atan2(player.pose.position[0] - x, player.pose.position[2] - z)
      player.step({ forward: 1, strafe: 0, fast: false, jump: false, descend: false }, 1 / 60)
    }
    expect(remaining, `route at ${x}, ${z}, player ${player.pose.position.join(', ')}`).toBeGreaterThan(0)
  }
  return player.pose.position
}

export function walkable(read: BlockReader, origin: [number, number], y: number) {
  const queue: [number, number][] = [origin]
  const visited = new Set([origin.join(',')])
  for (let i = 0; i < queue.length && i < 10000; i++) {
    const [x, z] = queue[i]
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const next: [number, number] = [x + dx, z + dz]
      const [nx, nz] = next, key = next.join(',')
      if (visited.has(key) || read(nx, y, nz) !== Block.Air ||
        !bodyClear([nx + .5, y, nz + .5], read) ||
        bodyClear([nx + .5, y - .025, nz + .5], read)) continue
      visited.add(key)
      queue.push(next)
    }
  }
  return visited
}

export function terrainReader(terrain: Terrain) {
  const columns = new Map<string, ReturnType<Terrain['generateColumn']>>()
  return (x: number, y: number, z: number) => {
    const dock = terrain.dock.voxel(x, y, z)
    if (dock !== undefined) return dock
    const cx = chunkOf(x), cz = chunkOf(z), key = `${cx},${cz}`
    let column = columns.get(key)
    if (!column) columns.set(key, column = terrain.generateColumn(cx, cz))
    return columnVoxel({ ...column, oceanFloor: column.oceanFloor ?? undefined }, localOf(x), y, localOf(z))
  }
}
