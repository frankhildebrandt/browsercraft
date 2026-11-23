import { expect, test } from 'vitest'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { chunkOf, columnIndex, columnKey, localOf, type Vec3 } from '../src/world/grid'
import { PrefabColumn } from '../src/world/prefabs/prefab-column'
import { Terrain } from '../src/world/terrain'

const seed = 'alpen:Graubünden-3~reich'

test('both ascents share a trailhead on the dock and can be followed without jumping', () => {
  const terrain = new Terrain(seed, undefined, 768, 'oval')
  const { dock } = terrain
  const columns = new Map<string, Uint16Array>()
  const read = (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) {
      const data = terrain.generate(cx, cz)
      new PrefabColumn(data, cx, cz).place(dock)
      columns.set(key, data)
    }
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))] ?? Block.Air
  }
  const signs = [...terrain.trailSignBlocks()].filter(([, id]) => id === Block.TrailSign)
  const paths = terrain.hikingTrails.map(trail => trail.dockApproach!)
  expect(paths).toHaveLength(2)
  const [hx, hy, hz] = dock.trailHead
  expect(paths.every(path => path[0].join() === [hx, hy, hz - 1].join())).toBe(true)
  const signDirections = signs.map(([cell]) => {
    expect(read(...cell)).toBe(Block.TrailSign)
    return terrain.trailDirections(cell)!
  })
  expect(signDirections.some(list => list.some(arm => arm.name === 'Almhütte'))).toBe(true)
  expect(signDirections.some(list => list.length === 2 && list.every(arm => arm.name.startsWith('Gipfel')) &&
    (list[0].dx !== list[1].dx || list[0].dz !== list[1].dz))).toBe(true)
  expect(signs.some(([[x, , z]]) => Math.hypot(x - hx, z - hz) <= 10)).toBe(true)

  for (const path of paths) {
    const player = new PlayerController({ position: [...dock.position], yaw: 0, pitch: 0 }, read)
    const waypoints: Vec3[] = []
    for (let z = Math.floor(dock.position[2]) - 1; z >= hz; z--) waypoints.push([hx, hy, z])
    waypoints.push(...path)
    for (const [x, , z] of waypoints) {
      for (let tick = 0; tick < 110; tick++) {
        const [px, , pz] = player.pose.position
        const dx = x + .5 - px, dz = z + .5 - pz
        if (Math.hypot(dx, dz) <= .04) break
        if (tick === 109) throw new Error(`Blocked going from ${player.pose.position} to ${x},${z}`)
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.step({ forward: .45, strafe: 0, fast: false, descend: false, jump: false }, 1 / 60)
      }
    }
    expect(player.pose.position[1]).toBeGreaterThan(path.at(-1)![1])
  }
})
