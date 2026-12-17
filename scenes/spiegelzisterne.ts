import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 47, 0, 1000)
  const open = parameters.choice('zulauf', 'offen', ['offen', 'zu']) === 'offen'
  const island = { seed: `marmorkarst:Merets Probe ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'mirror-cistern')
  if (!p) throw new Error(`Keine Spiegelzisterne auf ${island.seed}`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const half = Number(p.configuration.get('Gewölbehalbweite'))
  const day = { time: 143, weather: 'clear', effect: 'none' } as const
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { nasseSilberaugen: open ? 3 : 0, wandspiegelLeuchtet: open, zulaufOffen: open },
    build({ world, simulation }) {
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const input = new InteractionSystem(session)
        session.player.teleport({ position: point(2, -11, -5.8), yaw: 0, pitch: 0 })
        for (const [x, y] of [[2, -9], [0, -10]]) {
          const eye = session.player.eye, target = point(x, y + .5, -8)
          const dx = eye[0] - target[0], dz = eye[2] - target[2]
          session.player.pose.yaw = Math.atan2(dx, dz)
          session.player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(dx, dz))
          input.step({ mine: false, place: true, force: false, interact: true }, .25, p.world(x, y, -8))
        }
        for (let i = 0; i < 100; i++) world.water.advance(1 / 15)
      }
      return { anker: [p.x, p.y, p.z].join(' / '), bauform: [...p.configuration.values()].join(' · '),
        nasseSilberaugen: [[0, -2], [-2, -4], [2, -4]].filter(([x, z]) => waterStrength(world.voxelAt(...p.world(x, -12, z))) > 0).length,
        wandspiegelLeuchtet: world.read(...p.world(0, -7, -14)) === Block.Rimeglass,
        zulaufOffen: world.read(...p.world(0, -10, -8)) === Block.OpenSalternValve }
    },
    views: [
      { ...day, name: 'karstrose', eye: point(13, 16, 23), target: point(0, 7.7, -3) },
      { ...day, name: 'bluetenkranz', eye: point(-9, 29, 16), target: point(0, 6, -3.5) },
      { ...day, name: 'treppengang', eye: point(1.0, -4.1, 6.5), target: point(0, -8.7, -9) },
      { ...day, name: 'messkammer', eye: point(-2.4, -8.2, .5), target: point(.5, -8.2, -10) },
      { ...day, name: 'pegelkruege', eye: point(3, -9.1, -2.4), target: point(2 - half, -8.8, -6.8) },
      { ...day, name: 'silberaugen', eye: point(5, -6.9, -1.3), target: point(0, -10.7, -6) },
    ],
  }
})
