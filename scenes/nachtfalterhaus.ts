import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 999)
  const open = parameters.choice('fach', 'offen', ['offen', 'zu']) === 'offen'
  const island = { seed: `daemmerhain:Dochtwache ${seed}~reich`, width: 768, shape: 'oval', biome: 'daemmerhain' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome).prefabs
    .find(site => site.design.id === 'expedition-moth-house')
  if (!p) throw new Error('Das Nachtfalterhaus fehlt auf dieser Insel. Prüfseeds sind 0 und 9.')
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const z = 1 - p.length
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { augenlichter: open ? 2 : 0, fachOffen: open, lampenvorrat: true },
    build({ world, simulation }) {
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: point(0, 1, z + 2.7), yaw: -p.rotation * Math.PI / 2, pitch: -.04 })
        new InteractionSystem(session).step({ mine: false, place: true, force: false }, .25, p.world(0, 2, z))
      }
      return {
        anker: [p.x, p.y, p.z].join(' / '), bauform: [...p.configuration.values()].join(' · '),
        augenlichter: [-2, 2].filter(x => world.read(...p.world(x, 4, z)) === Block.Witchglass).length,
        fachOffen: world.read(...p.world(0, 1, z)) === Block.Air,
        lampenvorrat: world.chests.hasItems(p.chests[0].at),
      }
    },
    views: [
      { name: 'fluegel', eye: point(1.5, 34, 20), target: point(0, 6, 2), time: 160, weather: 'clear', effect: 'none' },
      { name: 'portal', eye: point(-3.5, 10.5, 33), target: point(0, 7.8, 2), time: 208, weather: 'clear', effect: 'none' },
      { name: 'stube', eye: point(.8, 2.72, p.length - .5), target: point(-.2, 2.6, z), time: 148, weather: 'clear', effect: 'none' },
      { name: 'dochtzug', eye: point(1.05, 2.65, z + 5.2), target: point(0, 2.85, z), time: 148, weather: 'clear', effect: 'none' },
    ],
  }
})
