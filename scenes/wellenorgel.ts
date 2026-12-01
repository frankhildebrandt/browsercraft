import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 3, 0, 1000)
  const island = { seed: `sturmwerften:Schiefer Atem ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'wave-organ-house')
  if (!p) throw new Error(`Keine Wellenorgel auf ${island.seed}. Prüfseeds sind 3 und 5.`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const side = p.configuration.get('Windwurf') === 'Backbord' ? -1 : 1
  const count = Number(p.configuration.get('Pfeifen'))
  const span = (count - 1) * 2 + 3
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { tasten: 3, lotstruhe: true, landsteg: true },
    build({ world }) {
      const keys = [Block.OrganBassKey, Block.OrganThirdKey, Block.OrganFifthKey]
      return { tasten: keys.filter((key, i) => world.baseAt(...p.world(2 * i - 2, 3, p.length - 2)) === key).length,
        lotstruhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        landsteg: p.accessPoints.length > 0, anker: [p.x, p.y, p.z].join(' / '),
        pfeifen: count, windwurf: String(p.configuration.get('Windwurf')), ausladung: Number(p.configuration.get('Ausladung')) }
    },
    views: [
      { name: 'brandungsseite', eye: point(side * 18, 13.5, 28 + count * 1.65), target: point(side * 1.5, count === 7 ? 11.6 : 9.2, 1),
        time: 145, weather: 'clear', effect: 'none' },
      { name: 'spieltisch', eye: point(-3.2, 3.9, -p.length + 1), target: point(.55, 3.85, p.length - 1),
        time: 145, weather: 'clear', effect: 'none' },
      { name: 'lotsenwache', eye: point(span - 2.4, 4.1, p.length - 2), target: point(-span + 4, 3.05, -p.length + 1.5),
        time: 145, weather: 'clear', effect: 'none' },
    ],
  }
})
