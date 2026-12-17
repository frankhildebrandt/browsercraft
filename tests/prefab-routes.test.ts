import { test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { sampleSite } from './helpers/prefab-site'
import { followPrefabRoute, hasPrefabRoute } from './helpers/prefab-routes'

const sites = islandPrefabCatalog.designs.filter(hasPrefabRoute)

test.each(sites)('$name can be traversed with the player in all four orientations', design => {
  for (let i = 0; i < 12; i++) {
    const { site, ground } = sampleSite(design, i)
    const read = (x: number, y: number, z: number) => site.writtenBlock([x, y, z]) ??
      (y <= ground(x, z) ? Block.Stone : y <= 30 ? Block.Water : Block.Air)
    followPrefabRoute(site, read)
  }
})
