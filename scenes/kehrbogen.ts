import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 106, 0, 1000)
  const siding = parameters.choice('gleis', 'ladung', ['ladung', 'strecke']) === 'ladung'
  const island = { seed: `alpen:Kehrrötel ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'alpen-kehrbogen')
  if (!p) throw new Error(`Kein Kehrbogen auf ${island.seed}`)
  const pt = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: 160, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { aufLadegleis: siding, aufStreckengleis: !siding },
    build({ world, simulation }) {
      if (siding) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const player = session.player
        player.teleport({ position: pt(6, 9, -16), yaw: 0, pitch: 0 })
        const eye = player.eye, aim = pt(7, 9.5, -16)
        player.pose.yaw = headingTo(eye, aim)
        player.pose.pitch = Math.atan2(aim[1] - eye[1], Math.hypot(aim[0] - eye[0], aim[2] - eye[2]))
        new InteractionSystem(session).step({ mine: false, place: true, interact: true, force: false }, .25)
      }
      return { form: String(p.configuration.get('Gewölbe')), anker: [p.x, p.y, p.z].join(' / '),
        aufLadegleis: world.read(...p.world(10, 9, -19)) === B.DepotCart,
        aufStreckengleis: world.read(...p.world(8, 9, -19)) === B.DepotCart }
    },
    views: [
      { ...day, name: 'bogen', eye: pt(-23, 12, 8), target: pt(4, 4, -2) },
      { ...day, name: 'kurve', eye: pt(-9, 25, 30), target: pt(4, 6, -4) },
      { ...day, name: 'pfeiler', eye: pt(-4, 1, 8), target: pt(8, 5, -4) },
      { ...day, name: 'galerie', eye: pt(7, 10.8, -11.9), target: pt(8.7, 10.2, -20.5) },
      { ...day, name: 'ladegleis', eye: pt(6.4, 10.8, -14.6), target: pt(9, 9.4, -18.4) },
    ],
  }
})
