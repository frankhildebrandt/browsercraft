import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block as B } from '../src/world/block-ids'
import { Terrain } from '../src/world/terrain'
import { biomeLore } from '../src/game/npcs/lore/biomes'
import { lorePlaces } from '../src/game/quests/quest-board'
import { loreQuests } from '../src/game/quests/lore-quests'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'

test('the ashlands seed vault joins the biome as a single additional discovery', () => {
  const vaults = islandPrefabCatalog.designs.filter(p => p.id === 'maras-seed-vault')
  expect(vaults).toHaveLength(1)
  expect(islandPrefabCatalog.regionalFor('aschelande')).toContain(vaults[0])
})

test('the sorting capsule checks the drawer and opens it only at the hem setting', () => {
  for (let facing = 0; facing < 4; facing++) {
    const atRest = blocks[B.SeedCapsule + facing]
    const oil = blocks[atRest.useReplacement!]
    const hem = blocks[oil.useReplacement!]
    expect(atRest.useLinks).toEqual([{ offset: [0, -1, 0], from: B.SeedDrawer, to: B.SeedDrawer }])
    expect(oil.useLinks).toEqual([{ offset: [0, -1, 0], from: B.SeedDrawer, to: B.Air }])
    expect(hem.useLinks).toEqual([{ offset: [0, -1, 0], from: B.Air, to: B.SeedDrawer }])
    expect(hem.useReplacement).toBe(atRest.id)
    expect(hem.parts).not.toEqual(oil.parts)
  }
})

test.each([
  { seed: 0, camp: [-85, 39, -46, 1], kiln: [109, 34, -224, 1] },
  { seed: 1, camp: [-61, 48, 73, 1], kiln: [-34, 42, -42, 0] },
])('Maras Saum $seed keeps both earlier chapters at their published sites and adds a visit to the vault', ({ seed, camp, kiln }) => {
  const t = new Terrain(`aschelande:Maras Saum ${seed}~reich`, undefined, 768, 'oval')
  const locations = t.prefabs.map(p => [p.design.id, p.x, p.y, p.z, p.rotation])
  expect(locations).toContainEqual(['regional-aschelande-camp', ...camp])
  expect(locations).toContainEqual(['regional-aschelande-kiln', ...kiln])
  const vault = t.prefabs.find(p => p.design.id === 'maras-seed-vault')!
  const quests = loreQuests(biomeLore.aschelande, lorePlaces(t), 0)
  expect(quests.find(q => q.id === 'q102')?.objectives[0]).toMatchObject({
    kind: 'visit', at: vault.accessPoints[0].at, place: vault.design.name,
  })
})
