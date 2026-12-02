import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.choice('insel', 'Gratlicht 41', ['Gratlicht 41', 'Firnglas 288'])
  const warm = parameters.choice('glocke', 'eis', ['eis', 'warm']) === 'warm'
  const island = { seed: `alpen:${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'alpen-gratoberlicht')
  if (!p) throw new Error(`Kein Gratoberlicht auf ${island.seed}`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: 160, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { aufgetaut: warm },
    build({ world, simulation }) {
      if (warm) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: point(-2, 9, -2), yaw: 0, pitch: 0 })
        const eye = session.player.eye, target = point(-2, 10.3, -4)
        session.player.pose.yaw = headingTo(eye, target)
        session.player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
        new InteractionSystem(session).step({ mine: false, place: true, force: false }, .25)
      }
      return { lichtgrat: String(p.configuration.get('Lichtgrat')), aufgetaut: world.read(...p.world(-2, 12, -4)) === B.ArrivalBell }
    },
    views: [
      { ...day, name: 'grat', eye: point(18, 12, 21), target: point(0, 7.5, 0) },
      { ...day, name: 'falten', eye: point(14, 24, 15), target: point(0, 9, 0) },
      { ...day, name: 'trockenraum', eye: point(-4.3, 2.8, 4.7), target: point(2.7, 2.3, .9) },
      { ...day, name: 'kaskade', eye: point(3.2, 3.2, 4.7), target: point(5, 5, -2.6) },
      { ...day, name: 'kojen', eye: point(-.4, 10.8, 2.2), target: point(-4.1, 10, -1.6) },
      { ...day, name: 'glocke', eye: point(-.55, 10.9, -1.3), target: point(-2, 11.45, -4) },
    ],
  }
})
