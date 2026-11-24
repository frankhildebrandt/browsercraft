import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import pumpHouse from '../src/world/prefabs/island/definitions/shore/shore-tower/pumpenhaus-am-strand'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { seedHash } from '../src/world/noise'

test('the pump house keeps the inland service route and separates stored water from the settling basin', () => {
  const layouts = new Set<string | number | undefined>()
  const sides = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  for (let seed = 0; seed < 40; seed++) {
    const p = new IslandPrefab(pumpHouse, [43, 40, -12], seedHash(`Pump House ${seed}`),
      prefabPalette('temperate', pumpHouse, seed), () => 39, undefined, seed % 4)
    const rear = p.length - 2
    const layout = p.configuration.get('Wasserlauf')
    const side = p.configuration.get('Ablassseite')
    const channel = (side === 'Links' ? -1 : 1) * (p.width - 1)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))

    layouts.add(layout)
    sides.add(side)
    conditions.add(p.configuration.get('Erhaltung'))
    const [nx, , nz] = p.world(0, 0, -1)
    expect(p.accessPoints[0]?.at).toEqual(p.world(0, -1, -p.length - 4))
    expect(p.accessPoints[0]?.outward).toEqual([nx - p.x, nz - p.z])
    for (let z = -p.length - 2; z <= rear + 1; z++) {
      expect([at(0, 1, z), at(0, 2, z)]).toEqual([Block.Air, Block.Air])
    }
    expect(at(channel, 1, rear)).toBe(Block.SalternValve)
    expect(at(channel, 2, rear)).toBe(Block.Air)
    expect(at(channel, -1, rear)).toBe(Block.WindAshlar)
    expect(at(channel, -1, rear - 1)).toBe(Block.Water)
    expect(at(channel, -1, rear + 1)).toBe(Block.Air)
    expect(at(channel, -2, rear + 4)).toBe(Block.Air)
    expect(at(channel, -2, rear + 6)).toBe(layout === 'Doppelbecken' ? Block.Air : undefined)
    expect(at(channel, 0, rear + 1)).toBe(layout === 'Gedeckter Kanal' ? Block.CopperGrille : Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual({ id: Block.RopeCoil, count: 1 })
  }
  expect(layouts).toEqual(new Set(['Offene Rinne', 'Gedeckter Kanal', 'Doppelbecken']))
  expect(sides.size).toBe(2)
  expect(conditions.size).toBe(2)
})
