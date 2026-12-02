import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 27, 0, 1000)
  const open = parameters.choice('quelle', 'offen', ['offen', 'zu']) === 'offen'
  const island = { seed: `alpen:Quellstimme ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(site => site.design.id === 'alpen-schichtbad')
  if (!p) throw new Error(`Kein Schichtbad auf ${island.seed}`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const tall = p.configuration.get('Dachlandschaft') === 'Hohe Klangwarte'
  const side = tall ? 1 : -1
  const day = { time: 181, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 5, chunks: { x: [cx - 2, cx + 2], z: [cz - 2, cz + 2] },
    expected: { quelleOffen: open, wasserImBecken: true },
    build({ world, simulation }) {
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const interact = new InteractionSystem(session)
        function strike(x: number, z: number, fromX: number) {
          session.player.teleport({ position: point(fromX, 1, -3), yaw: 0, pitch: 0 })
          const target = point(x, 1.5, z), eye = session.player.eye
          session.player.pose.yaw = headingTo(eye, target)
          session.player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
          interact.step({ place: true, mine: false, force: false, interact: true }, .3)
        }
        for (const pitch of [0, 1, 2]) if (pitch !== p.configuration.get('Stumme Lage')) strike((pitch - 1) * 3, -2, (pitch - 1) * 3)
        strike(0, -5, 1)
      }
      return { form: String(p.configuration.get('Dachlandschaft')), quelleOffen: world.read(...p.world(0, 1, -7)) === B.Air,
        wasserImBecken: world.read(...p.world(side * 6, 0, 0)) === B.Water }
    },
    views: [
      { ...day, name: 'dachlandschaft', time: tall ? 181 : 60,
        eye: tall ? point(19, 15, 29) : point(-17, 14, 26), target: point(0, 3.5, 4) },
      { ...day, name: 'ankunft', eye: point(2.5, 3.2, 19.5), target: point(-.8, 3.1, 10) },
      { ...day, name: 'klangraum', eye: point(.5, 2.65, 12.5), target: point(-.1, 2.6, 7) },
      { ...day, name: 'kleines-bad', eye: point(side * 2.4, 3.2, -4.6), target: point(side * 8, .9, .8) },
      { ...day, name: 'klangweiser', eye: point(1.3, 3.2, 2.1), target: point(-.3, 1.4, -4.8) },
      { ...day, name: 'quellnische', eye: point(-1.6, 2.5, -8.3), target: point(.5, .9, -11.9) },
    ],
  }
})
