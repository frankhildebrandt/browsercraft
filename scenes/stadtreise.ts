import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'

const buildings = {
  'hamburger-rathaus': { seed: 'sturmwerften:Stadtreise 2~reich',
    exterior: [[-19, 16, 31], [0, 13, 1]], interior: [[14, 3.8, 6], [9.2, 2, -2.8]] },
  'koelner-dom': { seed: 'kronenfall:Stadtreise 1~reich',
    exterior: [[-24, 20, 38], [0, 15, 3]], interior: [[-.8, 3.1, 12.5], [0, 5.1, -12]] },
  'deutscher-bundestag': { seed: 'urban:Stadtreise 0~reich',
    exterior: [[18, 16, 30], [0, 7, 1]], interior: [[-9.2, 5.1, 8.1], [1, 2.1, -2.6]] },
} as const

export default defineScene(parameters => {
  const id = parameters.choice('bau', 'hamburger-rathaus', Object.keys(buildings) as (keyof typeof buildings)[])
  const { seed, exterior, interior } = buildings[id]
  const island = { seed, generator: 84, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(seed, island.generator, island.width, island.shape)
  const prefab = terrain.prefabs.find(p => p.design.id === id)
  if (!prefab) throw new Error(`Fundort fehlt: ${id} auf ${seed}`)
  const worldPoint = ([x, y, z]: readonly [number, number, number]): Vec3 => {
    const [wx, wy, wz] = prefab.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(prefab.x), cz = chunkOf(prefab.z)
  const view = (name: string, [eye, target]: typeof exterior | typeof interior): SceneView =>
    ({ name, eye: worldPoint(eye), target: worldPoint(target), time: 135, weather: 'clear',
      graphics: name === 'innen' ? { environmentLighting: 'on', shadowResolution: 'off', exposure: .45, lightSources: '32' } : {} })
  // These lamps light the photographs in the isolated scene world.
  const lamps: Vec3[] = id === 'hamburger-rathaus' ? [[9, 5, -3], [12, 5, 4]]
    : id === 'deutscher-bundestag' ? [[-6, 7, 3], [6, 7, 3], [0, 7, -5]] : []
  return {
    build(scene) {
      for (const lamp of lamps) scene.world.set(...prefab.world(...lamp), Block.QuartzLantern)
    },
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    views: [view('aussen', exterior), view('innen', interior)],
  }
})
