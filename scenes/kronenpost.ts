import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 999)
  const sent = parameters.choice('brief', 'oben', ['oben', 'unten']) === 'oben'
  const island = { seed: `mammutwald:Fährwachs ${seed}~reich`, width: 768, shape: 'oval', biome: 'mammutwald' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome).prefabs
    .find(site => site.design.id === 'mammutwald-crown-post')
  if (!p) throw new Error('Die Kronenpost fehlt auf dieser Insel. Prüfseeds sind 0 und 1.')
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const height = Number(p.configuration.get('Wipfelhöhe'))
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { briefOben: sent, fachOffen: sent, faehrlicht: true },
    build({ world, simulation }) {
      if (sent) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const eye = point(-2, 2.62, 12), letter = point(-2, 2.33, 9)
        session.player.teleport({ position: point(-2, 1, 12), yaw: headingTo(eye, letter), pitch: Math.atan2(-.29, 3) })
        new InteractionSystem(session).step({ mine: false, place: true, force: false }, .25, p.world(-2, 2, 9))
      }
      return { anker: [p.x, p.y, p.z].join(' / '), bauform: [...p.configuration.values()].join(' · '),
        briefOben: world.read(...p.world(-2, 14, 9)) === Block.ArrivedFerryLetter,
        fachOffen: world.read(...p.world(-2, 13, 9)) === Block.Air,
        faehrlicht: world.chests.hasItems(p.chests[0].at) }
    },
    views: [
      { name: 'baumhaus', eye: point(23, 24.5, 37.5), target: point(0, height * .52, 1), time: 160, weather: 'clear', effect: 'none' },
      { name: 'siegelgiebel', eye: point(6, 13.2, 22), target: point(-1, 17.4, 8), time: 200, weather: 'clear', effect: 'none' },
      { name: 'wurzelpost', eye: point(-4.2, 3.2, 14.6), target: point(-1.3, 2.4, 8.5), time: 160, weather: 'clear', effect: 'none' },
      { name: 'aufriss', eye: point(24, 11, 16), target: point(0, 15, 2), time: 170, weather: 'clear', effect: 'none' },
      { name: 'schreibpult', eye: point(-.8, 14.7, 7.1), target: point(4, 14.8, 10.1), time: 155, weather: 'clear', effect: 'none' },
      { name: 'hochstube', eye: point(.1, 14.83, 4.55), target: point(-2.0, 14.7, 10), time: 155, weather: 'clear', effect: 'none' },
      { name: 'faehrfach', eye: point(-.8, 15.05, 6.7), target: point(-2, 14.4, 9.6), time: 155, weather: 'clear', effect: 'none' },
    ],
  }
})
