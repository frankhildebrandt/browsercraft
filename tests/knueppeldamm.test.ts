import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import dam from '../src/world/prefabs/island/definitions/forest/bridge/gebrochener-knueppeldamm'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the broken corduroy keeps a way around the gap', () => {
  const spans = new Set<number>()
  const gaps = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const beds = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(dam, [12, 70, -20], seedHash(`Knüppeldamm ${seed}`),
      prefabPalette('temperate', dam, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const step = Number(p.configuration.get('TrittX'))
    const kind = p.configuration.get('Bruch')
    const edge = p.configuration.get('Trittseite') === 'Links' ? -1 : 1
    const holes = kind === 'Zwei Lücken' ? [2, -2] : [2]
    spans.add(end * 2 + 1)
    gaps.add(kind)
    keeps.add(p.configuration.get('Trittseite'))
    beds.add(p.configuration.get('Bachbett'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      const hole = holes.includes(z)
      if (kind === 'Randbruch') {
        expect(at(0, 0, z)).not.toBe(Block.Air)
        expect(at(0, 0, z)).not.toBe(Block.Water)
        if (hole) expect(at(edge, 0, z)).toBe(Block.Air)
      } else if (hole) {
        expect(at(0, 0, z)).toBe(Block.Air)
        expect(at(step, 0, z)).not.toBe(Block.Air)
        expect(at(step, 0, z)).not.toBe(Block.Water)
      } else expect(at(0, 0, z)).not.toBe(Block.Water)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Bachbett') === 'Wasserlauf') expect(at(0, -1, 0)).toBe(Block.Water)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.RopeCoil }))
    expect(at(3, 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(gaps.size).toBe(3)
  expect(keeps.size).toBe(2)
  expect(beds.size).toBe(3)
  expect(conditions.size).toBe(2)
  expect(seals.size).toBe(2)
})
