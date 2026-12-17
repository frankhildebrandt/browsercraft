import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { ladderSupported } from '../src/world/collision-shape'
import { seedHash } from '../src/world/noise'
import { outpostSpecs, outposts } from '../src/world/prefabs/island/definitions/field/outpost/catalog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('fifty outposts keep a clear walk and a themed cache', () => {
  expect(outposts).toHaveLength(50)
  expect(new Set(outposts.map(design => design.id)).size).toBe(50)
  const kinds = new Set<string>()
  const spans = new Set<number>()
  for (const [index, design] of outposts.entries()) {
    const spec = outpostSpecs[index]
    const seals = new Set<string | number | undefined>()
    for (let seed = 0; seed < 8; seed++) {
      const p = new IslandPrefab(design, [8, 70, 4], seedHash(`${spec.name} ${seed}`),
        prefabPalette('temperate', design, seed), () => 70, undefined, seed % 4)
      const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
      const end = Number(p.configuration.get('Hoflänge'))
      spans.add(end)
      kinds.add(String(p.configuration.get('Art')))
      seals.add(p.configuration.get('Verschluss'))
      expect(p.accessPoints.length).toBeGreaterThan(0)
      for (let z = -end; z <= end; z++) {
        expect(at(0, 0, z)).toBe(spec.floor)
        if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
          const oak = at(0, 1, 0) ?? Block.Air
          expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
          expect(oak).toBeLessThan(Block.OakGate + 4)
        } else expect(at(0, 1, z)).toBe(Block.Air)
      }
      expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: spec.loot }))
      expect(p.chests).toHaveLength(1)
      if (spec.kind === 'Turm') {
        const rungs = [...p.overview()].filter(([, id]) => id >= Block.OakLadder && id < Block.OakLadder + 4)
        expect(rungs.length).toBeGreaterThanOrEqual(3)
        for (const [at, id] of rungs) {
          expect(ladderSupported(id, at, (x, y, z) => p.writtenBlock([x, y, z]) ?? Block.Air)).toBe(true)
        }
      }
    }
    if (spec.kind === 'Tor') expect(seals).toEqual(new Set(['Offen', 'Eichentor']))
    else expect(seals).toEqual(new Set([undefined]))
  }
  expect(kinds.size).toBe(8)
  expect(spans).toEqual(new Set([3, 5, 7]))
})

test('outposts differ by silhouette and story even without a palette or a quarter turn', () => {
  for (const seed of [17, 137, 478, 5123]) {
    const shapes = new Set<string>()
    for (const d of outposts) {
      const p = new IslandPrefab(d, [0, 50, 0], seed, prefabPalette('temperate', d, 0), () => 48, undefined, 0)
      const shape = [...p.overview()].map(([[x, y, z]]) => [Math.abs(x), y, z].join()).sort().join('/')
      expect(shapes.has(shape), d.name).toBe(false)
      shapes.add(shape)
    }
  }
  expect(new Set(outposts.map(d => d.lore.stories[0])).size).toBe(outposts.length)
})

test('the bowers span a slope on timber supports with an open bay under the floor', () => {
  for (const [i, design] of outposts.entries()) {
    if (outpostSpecs[i].kind !== 'Laube') continue
    const site = new IslandPrefab(design, [0, 70, 0], 123, prefabPalette('temperate', design, 0),
      x => 65 + Math.max(0, x), undefined, 0)
    const at = (x: number, y: number, z: number) => site.writtenBlock(site.world(x, y, z))
    expect(at(0, 0, 0)).toBe(outpostSpecs[i].floor)
    expect(at(0, -3, 0)).toBeUndefined()
    const footings = [...site.overview()].filter(([[, y], block]) => y === 67 && block === site.palette.beam)
    expect(footings.length).toBeGreaterThanOrEqual(2)
  }
})
