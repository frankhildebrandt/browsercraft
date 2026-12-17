import { expect } from 'vitest'
import { bodyClear, EYE } from '../../src/game/player'
import { Block } from '../../src/world/block-ids'
import type { BlockReader, Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import { raycast } from '../../src/world/raycast'

/** After opening the gate, a player standing slightly off centre must still be able to target the chest. */
export function checkTreasure(site: IslandPrefab, read: BlockReader) {
  const values = site.configuration
  if (!values.has('StandX')) return
  const at = (key: 'Stand' | 'Kisten') => site.world(
    Number(values.get(key + 'X')), Number(values.get(key + 'Y')), Number(values.get(key + 'Z')))
  const [x, y, z] = at('Stand')
  const chest = at('Kisten')
  const opened: BlockReader = (x, y, z) => {
    const id = read(x, y, z)
    return id === Block.OakGate || id === Block.OakGate + 1 ? Block.Air : id
  }
  expect(read(...chest), site.design.name).toBe(Block.Chest)
  for (const [dx, dz] of [[0, 0], [.18, 0], [-.18, 0], [0, .18], [0, -.18]]) {
    const feet: Vec3 = [x + .5 + dx, y, z + .5 + dz]
    expect(bodyClear(feet, opened), site.design.name).toBe(true)
    const eye: Vec3 = [feet[0], y + EYE, feet[2]]
    const aim: Vec3 = [chest[0] - x - dx, chest[1] + .35 - eye[1], chest[2] - z - dz]
    expect(raycast(eye, aim, opened)?.cell, site.design.name).toEqual(chest)
  }
}
