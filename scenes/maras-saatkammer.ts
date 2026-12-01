import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const open = parameters.choice('lade', 'offen', ['offen', 'zu']) === 'offen'
  const island = { seed: `aschelande:Maras Saum ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(site => site.design.id === 'maras-seed-vault')
  if (!p) throw new Error(`Keine Saatkammer auf ${island.seed}`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const twin = p.configuration.get('Kapselstand') === 'Hoher Zwillingsstand'
  const day = { time: 143, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { saatladeOffen: open, kapselAmSaum: open, saatportionen: 2 },
    build({ world, simulation }) {
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const player = session.player
        player.teleport({ position: point(0, -10, -6), yaw: 0, pitch: 0 })
        const target = point(0, -8.5, -9), eye = player.eye
        player.pose.yaw = headingTo(eye, target)
        player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
        const interact = new InteractionSystem(session)
        for (let i = 0; i < 2; i++) interact.step({ mine: false, place: true, force: false, interact: true }, .25)
      }
      return { anker: [p.x, p.y, p.z].join(' / '), stand: String(p.configuration.get('Kapselstand')),
        saatladeOffen: world.read(...p.world(0, -10, -9)) === Block.Air,
        kapselAmSaum: world.read(...p.world(0, -9, -9)) === Block.SeedCapsule + p.rotation + 8,
        saatportionen: world.chests.read(p.world(0, -10, -10)).count(Block.PoppySeedPacket) }
    },
    views: [
      { ...day, time: 184, name: 'kapselstand', eye: point(twin ? -15 : 14, 11, 32), target: point(0, 10, -3) },
      { ...day, time: 180, name: 'kronen', eye: point(-17, twin ? 36 : 25, 16), target: point(0, twin ? 21 : 13, -4) },
      { ...day, name: 'bimstor', eye: point(5, 3.6, 19), target: point(0, .8, 8) },
      { ...day, name: 'saatarchiv', eye: point(-1.6, -7.7, .5), target: point(.5, -6.9, -10.5) },
      { ...day, name: 'saatfach', eye: point(0, -8.4, -6.5), target: point(0, -9.45, -9.5) },
      { ...day, name: 'sortiertisch', eye: point(2.2, -7.85, -6.4), target: point(0, -9.2, -9.6) },
    ],
  }
})
