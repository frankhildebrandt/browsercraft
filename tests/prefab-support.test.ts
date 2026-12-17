import { expect, test } from 'vitest'
import { isSolid } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { ladderSupported } from '../src/world/collision-shape'
import type { Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import type { TerrainHeight } from '../src/world/prefabs/island/prefab-builder'
import { sampleSite } from './helpers/prefab-site'
import { checkTreasure } from './helpers/prefab-treasure'

/** A chain can suspend a lantern. A plant or coil of rope cannot support a roof. */
function structural(block: number) {
  return isSolid(block) || block >= Block.HempBridgeHanger && block <= Block.CopperBridgeHanger
}

/** Flood the final voxels from the ground, once for structure and once for attached decoration. */
function unsupported(site: IslandPrefab, ground: TerrainHeight, includeDecorations: boolean) {
  const loose = new Map<string, Vec3>()
  const connected: Vec3[] = []
  for (const [at, block] of site.overview()) {
    if (block === Block.Water || block === Block.Air) continue
    if (!includeDecorations && !structural(block)) continue
    const [x, y, z] = at
    if (block === site.palette.food.block && site.writtenBlock([x, y - 1, z]) === Block.Water) continue
    if (y <= ground(x, z) + 1) connected.push(at)
    else loose.set(at.join(), at)
  }
  for (const [x, y, z] of connected) {
    for (const [dx, dy, dz] of offsets) {
      const key = [x + dx, y + dy, z + dz].join()
      const at = loose.get(key)
      if (!at) continue
      connected.push(at)
      loose.delete(key)
    }
  }
  return loose.values().next().value
}

const offsets = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]

/** Quest compartments open from the side by moving a drawer, seal or panel. */
const compartments = new Set(['mammutwald-crown-post', 'expedition-moth-house', 'alpen-putzsterne',
  'maras-seed-vault', 'kelp-ray-house'])

const families = [...new Set(islandPrefabCatalog.designs.map(design => design.family))]

test.each(families)('%s keeps structures supported, climbing holds attached and treasure accessible after rotation', family => {
  for (const design of islandPrefabCatalog.designs.filter(d => d.family === family)) {
    for (let i = 0; i < 8; i++) {
      const { site, ground } = sampleSite(design, i)
      checkTreasure(site, (x, y, z) => site.writtenBlock([x, y, z]) ?? Block.Air)
      if (!compartments.has(design.id)) {
        for (const { at: [x, y, z] } of site.chests) {
          const lid = site.writtenBlock([x, y + 1, z]) ?? Block.Air
          expect([Block.Air, Block.Water], design.name + ' chest lid').toContain(lid)
        }
      }
      if (site.configuration.has('MoosX')) {
        const [x, y, z] = ['MoosX', 'MoosY', 'MoosZ'].map(key => Number(site.configuration.get(key)))
        expect(site.writtenBlock(site.world(x, y, z)), design.name).toBe(Block.GlowMoss)
      }
      for (const [at, id] of site.overview()) {
        if (!ladderSupported(id, at, (x, y, z) => site.writtenBlock([x, y, z]) ?? Block.Air)) {
          throw new Error(`Unsupported ladder or ivy in ${design.name} at ${at}`)
        }
      }
      expect(unsupported(site, ground, false), design.name + ' ' + i).toBeUndefined()
      expect(unsupported(site, ground, true), design.name + ' ' + i).toBeUndefined()
    }
  }
})
