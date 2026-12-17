import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(params => {
  const name = params.choice('insel', 'Graubünden-3', ['Graubünden-3', 'Mines Tenne 1', 'Mines Tenne 2'])
  const done = params.choice('garbe', 'aufgestellt', ['aufgestellt', 'verbucht']) === 'verbucht'
  const island = { seed: 'alpen:' + name + '~reich', width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'alpen-hausmarkenstadel')!
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const tall = p.configuration.get('Speicherform') === 'Hoher Lüfterstadel'
  const fork = p.configuration.get('Bindriemen') === 'Gabelkerbe'
  const length = tall ? 5 : 7, x = fork ? -3 : 3, z = 3 - length
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: tall ? 140 : 58, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { garbe: done ? B.HayBale : fork ? B.ForkSheaf : B.ArchSheaf },
    build({ world, simulation }) {
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const player = session.player
      const input = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
        useChest: cell => { session.chest = cell } })
      function use(target: Vec3) {
        const eye = player.eye
        player.pose.yaw = headingTo(eye, target)
        player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
        input.step({ mine: false, place: true, force: false, interact: true }, .25)
      }
      player.teleport({ position: point(0, 6, length - 1), yaw: 0, pitch: 0 })
      use(point(-3, 6.5, length - 1))
      session.moveChest(INVENTORY_SIZE, 0)
      session.closeChest()
      player.teleport({ position: point(x, 6, z + 2), yaw: 0, pitch: 0 })
      use(point(x, 6.99, z))
      if (done) use(point(x, 8.5, z))
      return { form: String(p.configuration.get('Speicherform')), garbe: world.read(...p.world(x, 7, z)) }
    },
    views: [
      { ...day, name: 'stadel', eye: point(-16, 11, length + 20), target: point(0, 7, 0) },
      { ...day, name: 'steinplatten', eye: point(-8.8, 3.2, length + 2.7), target: point(-3.5, 3.15, length - 2.6) },
      { ...day, name: 'tenne', eye: point(0, 7.7, length + .5), target: point(0, 8.1, z) },
      { ...day, name: 'kerbholz', eye: point(x - 1.15, 7.95, z + 3), target: point(x, 7.72, z) },
    ],
  }
})
