import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const island = { seed: 'steppe:Violetter Kranz 2~reich', biome: 'steppe', width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const city = terrain.prefabs.find(p => p.design.id === 'violet-ring-city')
  if (!city) throw new Error('Zitadelle fehlt')
  const depth = Number(city.configuration.get('Nord-Süd-Spanne')) / 2
  const half = Number(city.configuration.get('Grösse')) / 2
  const end = Math.floor((half - 6) / Math.SQRT2)
  const total = 2 * end + 1
  const count = Math.round(total / 17)
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = city.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  function room(i: number, name: string, reverse = false) {
    const left = -end + Math.floor(i * total / count)
    const right = -end + Math.floor((i + 1) * total / count) - 1
    const mid = Math.floor((left + right) / 2)
    const front = Math.floor((depth - 3) * Math.sqrt(1 - (mid / (half - 3)) ** 2)) - 11
    return { name, eye: at(mid + (reverse ? -5 : 1), 2.9, front + 1),
      target: at(mid + (reverse ? 3 : -3), 2.6, front + 7), time: 165 }
  }
  const district = parameters.choice('bereich', 'ring', ['ring', 'palast'])
  const views = district === 'ring' ? [room(4, 'wohnstube'), room(5, 'laden'), room(5, 'ladenlicht', true)] : []
  views.push({ name: 'lesesaal', eye: at(-10, 2.8, -7), target: at(-14, 3, -17), time: 165 })
  if (district === 'palast') views.push(
    { name: 'koenigssaal', eye: at(1, 3, -1), target: at(0, 5.2, -18), time: 165 },
    { name: 'thron', eye: at(2.7, 4.5, -9), target: at(0, 5.8, -18), time: 165 },
    { name: 'bankettsaal', eye: at(12, 3, 15), target: at(15, 3, -5), time: 165 },
  )
  const xs = views.map(v => chunkOf(v.eye[0])), zs = views.map(v => chunkOf(v.eye[2]))
  return { island, views, chunks: { x: [Math.min(...xs) - 1, Math.max(...xs) + 1], z: [Math.min(...zs) - 1, Math.max(...zs) + 1] } }
})
