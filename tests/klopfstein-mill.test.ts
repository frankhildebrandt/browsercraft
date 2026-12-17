import { expect, test } from 'vitest'
import makeScene from '../scenes/zweiradmuehle'
import { blocks } from '../src/blocks/catalog'
import { Block as B } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import mill from '../src/world/prefabs/island/definitions/alpen-expeditionen/05-zweiradmuehle'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'

test('the mill uses an additional Alpine site and the published Graubünden landmarks stay in place', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContain(mill)
  expect(mill.infill).toBe('afterTrails')
  const terrain = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  expect(terrain.prefabs.map(p => [p.design.id, p.x, p.y, p.z, p.rotation])).toEqual(expect.arrayContaining([
    ['regional-alpen-lookout', 43, 98, 115, 3], ['regional-alpen-refuge', -99, 73, 31, 3],
  ]))
})

test.each([0, 1, 2, 3])('both sluices operate only their own race and persistently reversible drive in bearing %i', facing => {
  const p = new IslandPrefab(mill, [0, 60, 0], 24, prefabPalette('alpen', mill, 0), () => 59, undefined, facing)
  for (const x of [-5, 5]) {
    const gate = p.world(x, 3, 2), id = p.writtenBlock(gate)!
    const links = blocks[id].useLinks!, open = blocks[blocks[id].useReplacement!]
    const targets = links.map(({ offset: [dx, dy, dz], from, to }) => {
      const pos = [gate[0] + dx, gate[1] + dy, gate[2] + dz] as const
      expect(p.writtenBlock([...pos])).toBe(from)
      return [pos, to]
    })
    expect(targets).toEqual([
      [p.world(x, 2, 5), B.StrauberAxle + 4 + (facing + (x > 0 ? 2 : 0)) % 4],
      [p.world(x, 2, -3), (x < 0 ? B.MillRunner : B.BarleyStamp) + 2 + facing % 2],
      [p.world(x + Math.sign(x) * 2, 1, 5), B.MillJet],
    ])
    expect(blocks[links[1].from].station).toBeUndefined()
    expect(blocks[links[1].to].station).toBe(x < 0 ? 'mill' : 'stamp')
    expect(open.useReplacement).toBe(id)
    expect(open.useLinks).toEqual(links.map(({ offset, from, to }) => ({ offset, from: to, to: from })))
  }
})

test.each([
  ['17', 'mehl', 'Zwei Giebelhauben', '77 / 41 / -178 / 0'],
  ['3', 'gerste', 'Lange Laube', '20 / 45 / -124 / 2'],
])('the visitor takes grain, works both machines and returns with both products on island %s', (seed, antrieb, form, anker) => {
  const { report } = makeScene({ seed, antrieb })
  expect(report.measurements).toMatchObject({ form, anker })
  expect(report.differences).toEqual([])
})
