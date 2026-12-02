import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `alpen:Firnkrug ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(site => site.design.id === 'alpen-nevera')
  if (!p) throw new Error(`Keine Nevèra auf ${island.seed}`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const shed = p.configuration.get('Hofgestalt') === 'Spitzkappe mit kurzer Laube' ? -10 : 10
  const day = { time: 160, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 5, chunks: { x: [cx - 2, cx + 2], z: [cz - 2, cz + 2] },
    expected: { gekuehlt: true },
    build({ world, simulation }) {
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      session.player.teleport({ position: point(0, -7, -4), yaw: 0, pitch: 0 })
      const target = point(0, -5.55, -2), eye = session.player.eye
      session.player.pose.yaw = headingTo(eye, target)
      session.player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
      world.set(...p.world(0, -6, -2), B.MilkChurn)
      new InteractionSystem(session).step({ place: true, mine: false, force: false, interact: true }, .3)
      return { form: String(p.configuration.get('Hofgestalt')), gekuehlt: world.read(...p.world(0, -6, -2)) === B.ChilledMilkChurn }
    },
    views: [
      { ...day, name: 'hof', eye: point(shed * .70, 9.3, 23), target: point(shed * .35, 3.2, 0) },
      { ...day, name: 'rundbau', eye: point(-shed * 1.8, 8, 12), target: point(0, 3.2, 0) },
      { ...day, name: 'remise', eye: point(shed + 1, 2.6, 6), target: point(shed - .5, 1.8, -2) },
      { ...day, name: 'schacht', eye: point(-2.8, 2.4, 2.7), target: point(2.2, -5, -.8) },
      { ...day, name: 'eissims', eye: point(2.8, -4.5, -4.5), target: point(-.6, -5.7, -1.6) },
    ],
  }
})
