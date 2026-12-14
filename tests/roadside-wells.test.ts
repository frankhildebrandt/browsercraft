import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import fieldWell from '../src/world/prefabs/island/definitions/field/well/feldbrunnen'
import roadsideTrough from '../src/world/prefabs/island/definitions/field/well/wanderertrog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

const solid = (id: number | undefined) => id !== undefined && blocks[id]?.solid

function samples(design: typeof fieldWell) {
  return Array.from({ length: 32 }, (_, i) => new IslandPrefab(design, [12, 64, -43], seedHash(`Wasserstelle ${i}`),
    prefabPalette(i % 2 ? 'temperate' : 'steppe', design, i), () => 63, undefined, i % 4))
}

test('the field well has a lined shaft with water at the seeded depth and a ladder to the rim', () => {
  const plans = samples(fieldWell)
  expect(new Set(plans.map(p => p.configuration.get('Schachttiefe')))).toEqual(new Set([3, 4, 5]))
  expect(new Set(plans.map(p => p.configuration.get('Schachtweite')))).toEqual(new Set([1, 3]))
  expect(new Set(plans.map(p => p.configuration.get('Überdachung'))).size).toBe(3)
  for (const p of plans) {
    const wellX = Number(p.configuration.get('BrunnenX'))
    const depth = Number(p.configuration.get('Schachttiefe'))
    const edge = (Number(p.configuration.get('Schachtweite')) + 1) / 2
    expect(p.writtenBlock(p.world(wellX, -depth, 0))).toBe(Block.Water)
    expect(solid(p.writtenBlock(p.world(wellX, -depth, edge)))).toBe(true)
    expect(p.writtenBlock(p.world(wellX, 1, 1 - edge))).toBe(Block.OakLadder + (p.rotation + 2) % 4)
    expect(p.writtenBlock(p.world(0, 0, 1))).toBe(Block.GardenPaving)
    const [x, y, z] = p.world(wellX, 1 - depth, 0)
    const player = new PlayerController({ position: [x + .5, y, z + .5], yaw: -p.rotation * Math.PI / 2, pitch: 0 },
      (x, y, z) => p.writtenBlock([x, y, z]) ?? (y <= p.y - 1 ? Block.Stone : Block.Air))
    for (let tick = 0; tick < 180 && player.pose.position[1] < p.y + 2 - .01; tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(player.pose.position[1]).toBeCloseTo(p.y + 2, 1)
  }
})

test('the roadside trough offers a shallow water row with safe access and a filled supply chest', () => {
  const plans = samples(roadsideTrough)
  expect(new Set(plans.map(p => p.configuration.get('Troglänge')))).toEqual(new Set([3, 5, 7]))
  expect(new Set(plans.map(p => p.configuration.get('Rastplatz'))).size).toBe(3)
  for (const p of plans) {
    const trough = Number(p.configuration.get('TrogX'))
    const half = (Number(p.configuration.get('Troglänge')) - 1) / 2
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    for (let z = -half; z <= half; z++) {
      expect(at(trough, 0, z)).toBe(Block.Water)
      expect(at(trough, 1, z)).toBe(Block.Air)
      expect(solid(at(trough, -1, z))).toBe(true)
      for (const side of [-1, 1]) {
        expect(solid(at(trough + side, 0, z))).toBe(true)
        expect(solid(at(trough + side, 1, z))).toBe(true)
      }
    }
    for (const end of [-half - 1, half + 1]) expect(solid(at(trough, 0, end))).toBe(true)
    expect(at(0, 1, 2)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.length).toBeGreaterThan(1)
  }
})
