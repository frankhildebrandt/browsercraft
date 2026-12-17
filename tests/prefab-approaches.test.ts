import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import grove from '../src/world/prefabs/island/definitions/forest/grove/flechtenlabyrinth'
import moon from '../src/world/prefabs/island/definitions/mountain/observatory/mondwarte'
import marker from '../src/world/prefabs/island/definitions/mountain/summit-marker/sturmsaeule'
import lookout from '../src/world/prefabs/island/definitions/regional/alpen/lookout'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

/** One lane crosses a rock ledge while the other continues over the hollow. */
test.each([grove, moon, marker])('$name has a clear, reversible approach across a broken slope', design => {
  for (let rotation = 0; rotation < 4; rotation++) {
    const build = (ground: (x: number, z: number) => number) => new IslandPrefab(design, [0, 60, 0],
      0, prefabPalette('klippen', design, 0), ground, undefined, rotation)
    const flat = build(() => 59)
    const front = design === moon ? Number(flat.configuration.get('TürZ')) + 1 : Number(flat.configuration.get('Hoflänge'))
    const ground = (x: number, z: number) => {
      const dz = [z, -x, -z, x][rotation] - front
      if (dz <= 0) return 59
      if (dz === 2 && [x, z, -x, -z][rotation] === 0) return 61
      return 57
    }
    const p = build(ground)
    const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= ground(x, z) ? Block.Stone : Block.Air)
    const [x, y, z] = p.accessPoints[0].at
    const start: Vec3 = [x + .5, y + 1, z + .5]
    const player = new PlayerController({ position: [...start], yaw: 0, pitch: 0 }, read)
    const [tx, ty, tz] = p.world(0, 1, front)
    for (const [gx, gy, gz] of [[tx + .5, ty, tz + .5], start]) {
      const position = player.pose.position
      player.pose.yaw = Math.atan2(position[0] - gx, position[2] - gz)
      const gap = () => Math.hypot(position[0] - gx, position[2] - gz)
      for (let t = 0; gap() > .2 && t < 180; t++) {
        player.step({ forward: .7, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
      }
      expect(gap(), design.name).toBeLessThan(.25)
      expect(position[1]).toBeCloseTo(gy, 1)
      player.stopHorizontal()
    }
  }
})

test('a level landing leaves the foot of the stairs free for the public trail', () => {
  const height = 68
  const build = (ledge: number) => new IslandPrefab(lookout, [0, height, 0], 42, prefabPalette('alpen', lookout, 0),
    (_x, z) => z < ledge ? height - 1 : height, undefined, 0)
  const ledge = build(0).length + 2
  const p = build(ledge)
  const [approach] = p.accessPoints
  expect(approach.at).toEqual([0, height, ledge])
  expect(p.maxZ).toBeLessThan(approach.at[2])
})

const ridgeSites = islandPrefabCatalog.designs.filter(d => d.family === 'summit-marker' || d.family === 'rock-window')

test.each(ridgeSites)('$name keeps climbing room through each arch on a rising path', design => {
  for (let rotation = 0; rotation < 4; rotation++) {
    const ground = (x: number, z: number) => 64 - Math.floor([z, -x, -z, x][rotation] / 2)
    const p = new IslandPrefab(design, [0, 60, 0], rotation, prefabPalette('alpen', design, 0), ground, undefined, rotation)
    const read = (x: number, y: number, z: number) => {
      const id = p.writtenBlock([x, y, z])
      if (id === Block.OakGate || id === Block.OakGate + 1) return Block.Air
      return id ?? (y <= ground(x, z) ? Block.Stone : Block.Air)
    }
    const [x, y, z] = p.world(0, Number(p.configuration.get('LaufY')), Number(p.configuration.get('TürZ')))
    const [tx, ty, tz] = p.world(0, Number(p.configuration.get('ZielY')), 0)
    const player = new PlayerController({ position: [x + .5, y, z + .5], yaw: Math.atan2(x - tx, z - tz), pitch: 0 }, read)
    for (let i = 0; i < 220 && Math.hypot(player.pose.position[0] - tx - .5, player.pose.position[2] - tz - .5) > .2; i++) {
      player.step({ forward: .7, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    }
    expect(player.pose.position[0], design.name).toBeCloseTo(tx + .5, 0)
    expect(player.pose.position[2], design.name).toBeCloseTo(tz + .5, 0)
    expect(player.pose.position[1], design.name).toBeCloseTo(ty, 1)
  }
})

test('a lookout on a steep shoulder has recessed bays below its solid floor', () => {
  for (let rotation = 0; rotation < 4; rotation++) {
    const ground = (x: number, z: number) => [z, -x, -z, x][rotation] < 0 ? 50 : 59
    const site = new IslandPrefab(lookout, [0, 60, 0], 0, prefabPalette('alpen', lookout, 0), ground, undefined, rotation)
    const { width: w, length: l, palette: { stone } } = site
    const at = (x: number, y: number, z: number) => site.writtenBlock(site.world(x, y, z))
    for (let x = -w; x <= w; x++) expect(at(x, -1, -l)).toBe(stone)
    for (let y = -10; y <= -2; y++) expect(at(-w, y, -l)).toBe(stone)
    expect(at(1 - w, -4, -l)).toBeUndefined()
    expect(at(1 - w, -4, 1 - l)).toBe(stone)
    expect(at(1 - w, -1, l)).toBe(stone)
  }
})
