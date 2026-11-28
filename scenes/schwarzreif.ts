import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const interior = parameters.integer('thronsaal', 0, 0, 1) === 1
  const island = { seed: 'frostfjord:Schwarzreif 1~reich', biome: 'frostfjord', width: 3072, shape: 'oval' } as const
  const t = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = t.prefabs.find(p => p.design.id === 'blackfrost-citadel')
  if (!p) throw new Error('Der Schwarzreifgipfel fehlt.')
  const length = Number(p.configuration.get('Länge')), keep = Number(p.configuration.get('Thronsaal Z'))
  const width = Number(p.configuration.get('Breite')), height = Number(p.configuration.get('Höhe'))
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const [kx, , kz] = p.world(0, 0, keep)
  const chunks = (min: number, max: number, k: number): [number, number] =>
    interior ? [chunkOf(k) - 3, chunkOf(k) + 3] : [chunkOf(min) - 2, chunkOf(max) + 2]
  const floor = Math.floor(height * .23)
  return {
    island, lod: interior ? undefined : 'low', chunks: { x: chunks(p.minX, p.maxX, kx), z: chunks(p.minZ, p.maxZ, kz) }, detailDistance: interior ? 8 : 78,
    build({ world }) {
      const chest = p.chests.at(-1)!
      return { breite: p.maxZ - p.minZ + 1, laenge: p.maxX - p.minX + 1, hoehe: p.topY - p.minY + 1,
        thronfund: world.read(...chest.at) === Block.Chest }
    },
    expected: { thronfund: true },
    views: interior ? [
      { name: 'thron', eye: at(8, floor + 6, keep + 17), target: at(-1, floor + 13, keep - 8), time: 160, weather: 'clear' },
    ] : [
      { name: 'bergfeste', eye: at(width * 1.16, height * 1.35, length * .67), target: at(0, height * .29, -length * .06),
        time: 210, weather: 'clear' },
      { name: 'krone', eye: at(width * .46, height * .49, keep + height * 1.22),
        target: at(0, height * .50, keep), time: 203, weather: 'clear' },
      { name: 'aufstieg', eye: at(3, floor - 4, keep + width * .71), target: at(0, height * .51, keep),
        time: 228, sky: 'aurora', weather: 'clear' },
    ],
  }
})
