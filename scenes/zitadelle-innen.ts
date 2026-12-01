import { ringHomes } from '../src/world/prefabs/island/parts/violet-city/ring'
import { citadelHalf } from '../src/world/prefabs/island/definitions/field/landmarks/violetter-kranz'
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
  const keep = citadelHalf(half)
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = city.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  function room(use: 'Wohnstube' | 'Laden' | 'Backstube', name: string, reverse = false) {
    for (const face of [0, 2, 1, 3]) {
      const across = face % 2 ? depth : half, outward = face % 2 ? half : depth
      const home = ringHomes(city!, across, face).find(h => h.use === use)
      if (!home) continue
      const front = Math.floor((outward - 3) * Math.sqrt(1 - (home.mid / (across - 3)) ** 2)) - 11
      const point = (side: number, y: number, inset: number) => {
        const q = home.mid + side, d = (front + inset) * (face < 2 ? 1 : -1)
        return face % 2 ? at(d, y, q) : at(q, y, d)
      }
      return { name, eye: point(reverse ? -5 : 1, 2.9, 1), target: point(reverse || use === 'Backstube' ? 3 : -3, 2.6, 7), time: 165 }
    }
    throw new Error(`Kein Raum für ${use} im Häuserring`)
  }
  const district = parameters.choice('bereich', 'ring', ['ring', 'palast'])
  const views = district === 'ring' ? [room('Wohnstube', 'wohnstube'), room('Laden', 'laden'), room('Laden', 'ladenlicht', true), room('Backstube', 'backstube')] : []
  const wing = Math.floor(keep * .42)
  views.push({ name: 'lesesaal', eye: at(-wing - 1, 2.8, 3 - keep / 2), target: at(-wing - 4, 3, 4 - keep), time: 165 })
  if (district === 'palast') views.push(
    { name: 'koenigssaal', eye: at(1, 3, -1), target: at(0, 5.2, 3 - keep), time: 165 },
    { name: 'thron', eye: at(2.7, 4.5, 10 - keep), target: at(0, 5.8, 3 - keep), time: 165 },
    { name: 'bankettsaal', eye: at(wing + 2, 3, keep - 5), target: at(wing + 4, 3, -5), time: 165 },
  )
  const xs = views.map(v => chunkOf(v.eye[0])), zs = views.map(v => chunkOf(v.eye[2]))
  return { island, views, chunks: { x: [Math.min(...xs) - 1, Math.max(...xs) + 1], z: [Math.min(...zs) - 1, Math.max(...zs) + 1] } }
})
