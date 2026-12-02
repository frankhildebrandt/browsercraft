import { chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { raycast } from '../src/world/raycast'
import { Terrain } from '../src/world/terrain'
import { cellCenter } from '../tools/scenes/prefab-visit'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(params => {
  const examples = { steppe: 1, mediterran: 47, alpen: 126 } as const
  const biome = params.choice('biom', 'steppe', ['steppe', 'mediterran', 'alpen'])
  const seed = params.integer('seed', examples[biome], 0, 9999)
  const island = { seed: `${biome}:Sommerbühne ${seed}~reich`, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const arena = terrain.prefabs.find(site => site.design.id === 'shar-musikarena')
  if (!arena) throw new Error('Auf dieser Insel steht keine SHAR-Musikarena.')
  const at = (x: number, y: number, z: number) => cellCenter(arena.world(x, y, z))
  const audience = at(-2, 4.5, 14)
  const cx = chunkOf(arena.x), cz = chunkOf(arena.z)
  const day = { time: arena.rotation === 1 ? 177 : 58, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { freieSichtAufAufdruck: true },
    build: ({ world }) => {
      function visible(cell: Vec3) {
        const direction = cell.map((value, i) => value + .5 - audience[i]) as Vec3
        const hit = raycast(audience, direction, world.read, 40)
        return Boolean(hit && sameCell(hit.cell, cell))
      }
      // Check the whole backdrop from the audience in the finished island terrain.
      const backdrop: Vec3[] = []
      for (let x = -9; x <= 9; x++) for (let y = 6; y <= 10; y++) backdrop.push(arena.world(x, y, -11))
      return {
        freieSichtAufAufdruck: backdrop.every(visible),
        ausrichtung: arena.bearing, x: arena.x, y: arena.y, z: arena.z,
        ...Object.fromEntries(arena.configuration),
      }
    },
    views: [
      { ...day, name: 'arena', eye: at(14, 17, 26), target: at(0, 4, -1) },
      { ...day, name: 'buehne', eye: audience, target: at(0, 7, -7) },
    ],
  }
})
