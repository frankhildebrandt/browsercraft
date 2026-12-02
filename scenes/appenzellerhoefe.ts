import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(params => {
  const form = params.choice('haus', 'kreuzfirsthof', ['kreuzfirsthof', 'heidenhaus'])
  const seed = params.integer('seed', 0, 0, 999)
  const island = { seed: `alpen:Appenzellerland ${seed}~reich`, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const farms = terrain.prefabs.filter(site => site.design.id === `appenzell-${form}`)
  if (!farms.length) throw new Error(`Auf dieser Insel steht kein ${form}.`)
  const farm = farms[params.integer('nummer', 1, 1, farms.length) - 1]
  const point = (x: number, y: number, z: number) => farm.world(x, y, z)
  const exterior = form === 'heidenhaus' && farm.configuration.get('Nebenbau') === 'Holzschopf'
    ? point(-18, 8, 19) : point(-15, 9.5, 23)
  const cx = chunkOf(farm.x), cz = chunkOf(farm.z)
  const day = { time: farm.rotation === 1 ? 177 : 58, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    build: () => ({ haus: farm.design.name, anzahl: farms.length, ausrichtung: farm.bearing, x: farm.x, y: farm.y, z: farm.z }),
    views: [
      { ...day, name: 'hof', eye: exterior, target: point(0, 4.5, 0) },
      { ...day, name: 'fensterfront', eye: point(2, 4.3, 14), target: point(-5, 4, 4) },
      { ...day, name: 'stube', eye: point(-.8, 2.6, -2.7), target: point(-6, 2.15, 3) },
      { ...day, name: 'hofgruppe', eye: point(25, 20, 20), target: point(5, 6.8, -8) },
    ],
  }
})
