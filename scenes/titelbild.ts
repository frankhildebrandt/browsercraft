import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Frame a lantern-lit seed shipyard on the right and leave open water for the launcher menu on the left. */
export default defineScene(() => {
  const island = { seed: 'mangroven:Wiegenfahrt~normal', width: 512, shape: 'oval' } as const
  const shipyard = new Terrain(island.seed, undefined, island.width, island.shape).prefabs
    .find(site => site.design.id === 'expedition-seed-shipyard')
  if (!shipyard) throw new Error(`Die Saatwerft fehlt auf ${island.seed}.`)
  const side = shipyard.configuration.get('Liegeplatz') === 'Backbord' ? -1 : 1
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = shipyard.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(shipyard.x), cz = chunkOf(shipyard.z)
  return {
    island, lod: 'high', chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] }, detailDistance: 6,
    views: [{
      name: 'titelbild', eye: at(side * 17, 8.5, shipyard.length + 18), target: at(side * 13, 7.6, 0),
      time: 237, weather: 'clear', sky: 'goldSunset',
    }],
  }
})
