import { carpetHatchId } from '../src/blocks/families/carpet-hatch'
import { architectureDirections } from '../src/blocks/geometry'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Follow a hidden tunnel from the rug in a house through the turning wall into the smugglers' store. */
export default defineScene(parameters => {
  const index = parameters.integer('gang', 2, 0, 4)
  const island = { seed: 'urban:Kontor~normal', width: 512, shape: 'oval', biome: 'urban' } as const
  const { secretPassages } = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const passage = secretPassages[index]
  if (!passage) throw new Error(`Unter dieser Insel liegen nur ${secretPassages.length} Geheimgänge.`)
  const { prefab } = passage.works
  const [[[hx, hy, hz], , lid]] = prefab.volumes.filter(([, , block]) => block >= Block.CarpetHatch && block < Block.CarpetHatch + 4)
  const wall = lid - Block.CarpetHatch
  const [dx, dz] = architectureDirections[wall]
  const [[[wx, wy, wz], , panel]] = prefab.volumes.filter(([, , block]) => block >= Block.TurningWall && block < Block.TurningWall + 4)
  const [sx, sz] = architectureDirections[panel - Block.TurningWall]
  const at = (x: number, y: number, z: number): Vec3 => [x + .5, y, z + .5]
  const cx = chunkOf(prefab.x), cz = chunkOf(prefab.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 2, cx + 3], z: [cz - 2, cz + 3] },
    expected: { luke: true, truhe: true },
    build(scene) {
      const { world } = scene
      const luke = world.voxelAt(hx, hy, hz) === lid
      scene.write(hx, hy, hz, carpetHatchId(wall, true))
      for (const y of [0, 1]) scene.write(wx, wy + y, wz, Block.TurningWall + (panel - Block.TurningWall) + 4 + y * 8)
      return { luke, truhe: world.chests.hasItems(prefab.chests[0].at) }
    },
    views: [
      { name: 'luke', eye: at(hx + dx * 1.2, hy + 2.8, hz + dz * 1.2), target: at(hx - dx * .6, hy + .4, hz - dz * .6), time: 140 },
      { name: 'gang', eye: at(hx - dx, prefab.y + 2.4, hz - dz), target: at(hx - dx * 9, prefab.y + 1.8, hz - dz * 9), time: 140 },
      { name: 'versteck', eye: at(wx - sx * 1.2, wy + 1.5, wz - sz * 1.2), target: at(wx + sx * 8, wy + .6, wz + sz * 8), time: 140 },
    ],
  }
})
