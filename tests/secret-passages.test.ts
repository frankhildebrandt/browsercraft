import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { carpetHatchId } from '../src/blocks/families/carpet-hatch'
import { architectureDirections } from '../src/blocks/geometry'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { initialPrefabChests } from '../src/game/prefab-chests'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import { cellIndex, type Vec3 } from '../src/world/grid'
import type { IslandWidth } from '../src/world/island-size'
import type { SecretPassage } from '../src/world/prefabs/secret-passages/placement'
import { Terrain } from '../src/world/terrain'
import { flood, terrainReader } from './helpers/terrain-reader'

const island = (biome: IslandBiome, seed: string, width: IslandWidth = 512) =>
  new Terrain(`${biome}:${seed}`, undefined, width, 'oval', biome)
const islands = [['regenwald', 'Farn~reich', 768], ['winterlande', 'Eis~normal', 768], ['wueste', 'Karawane~normal', 512],
  ['mediterran', 'Hafen~normal', 512]] as const
const forward = { forward: 1, strafe: 0, jump: false, descend: false, fast: false }

const isHatch = (block: number) => block >= Block.CarpetHatch && block < Block.CarpetHatch + 4
const isDoor = (block: number) => block >= Block.TurningWall && block < Block.TurningWall + 16
const hatchesOf = ({ works: { prefab } }: SecretPassage) =>
  prefab.volumes.filter(([, , block]) => isHatch(block)).map(([at, , block]) => ({ at, wall: block - Block.CarpetHatch }))

test.each(islands)('hidden tunnels under %s:%s join every hatch with the hideout and its chest', (biome, seed, width) => {
  const terrain = island(biome, seed, width)
  const read = terrainReader(terrain)
  expect(terrain.secretPassages.length).toBeGreaterThan(0)
  const chests = new Set(initialPrefabChests(terrain).map(([index]) => index))
  for (const passage of terrain.secretPassages) {
    const { prefab } = passage.works
    const hatches = hatchesOf(passage)
    expect(hatches).toHaveLength(passage.houses.length)
    const walkable = (at: Vec3) => prefab.writtenBlock(at) !== undefined && (!blocks[read(...at)]?.solid || isDoor(read(...at)))
    const [{ at: chest }] = prefab.chests
    expect(chests.has(cellIndex(...chest))).toBe(true)
    for (const { at: [x, y, z], wall } of hatches) {
      expect(read(x, y, z)).toBe(carpetHatchId(wall))
      expect(read(x, y + 1, z)).toBe(Block.Air)
      expect(flood([x, y - 1, z], walkable, ([cx, cy, cz]) =>
        cy === chest[1] && Math.abs(cx - chest[0]) + Math.abs(cz - chest[2]) === 1)).toBe(true)
    }
  }
})

test.each(islands)('nobody gets stuck below %s:%s: the open hatch leads back into the room', (biome, seed, width) => {
  const terrain = island(biome, seed, width)
  const read = terrainReader(terrain)
  for (const passage of terrain.secretPassages) for (const { at: [x, y, z], wall } of hatchesOf(passage)) {
    const opened = (cx: number, cy: number, cz: number) =>
      cx === x && cy === y && cz === z ? carpetHatchId(wall, true) : read(cx, cy, cz)
    const [dx, dz] = architectureDirections[wall]
    const player = new PlayerController(
      { position: [x + .5, passage.works.prefab.y + 1, z + .5], yaw: Math.atan2(-dx, -dz), pitch: 0 }, opened)
    for (let t = 0; t < 1600 && !(player.grounded && player.pose.position[1] > y + .95); t++) player.step(forward, SIMULATION_STEP)
    expect(player.pose.position[1]).toBeCloseTo(y + 1, 1)
    expect(Math.floor(player.pose.position[0])).toBe(x + dx)
    expect(Math.floor(player.pose.position[2])).toBe(z + dz)
  }
})

test('a hideout can open into the cave network', () => {
  const terrain = island('regenwald', 'Farn~reich', 768)
  const read = terrainReader(terrain)
  const deepest = terrain.secretPassages.filter(({ works: { prefab } }) => {
    const [{ at }] = prefab.chests
    return flood([at[0], at[1] + 1, at[2]], cell => !blocks[read(...cell)]?.solid, ([, y]) => y < prefab.y - 20, 60_000)
  })
  expect(deepest.length).toBeGreaterThan(0)
})

test('residents above a tunnel know a rumor about it', () => {
  const terrain = island('mediterran', 'Hafen~normal')
  const [{ houses: [house] }] = terrain.secretPassages
  const home = npcSettlements(terrain).flatMap(({ sites }) => sites).find(({ at }) => Math.hypot(at[0] - house.x, at[2] - house.z) < 30)
  expect(home?.placeLore?.length).toBeGreaterThan(house.design.lore.stories.length)
})

test('planning is repeatable and stays off sparse islands', () => {
  const plan = () => island('winterlande', 'Eis~normal', 768).secretPassages.map(({ works: { prefab } }) => prefab.volumes)
  expect(plan()).toEqual(plan())
  expect(island('winterlande', 'Eis~vereinzelt', 768).secretPassages).toEqual([])
})
