import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 130, 0, 1000)
  const served = parameters.choice('tisch', 'frei', ['frei', 'gedeckt']) === 'gedeckt'
  const island = { seed: `alpen:Passlicht ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'alpen-letzte-schale')
  if (!p) throw new Error(`Kein Hospiz auf ${island.seed}`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: 160, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { tischlicht: served, serviert: served, vorrat: served ? 0 : 1 },
    build({ world, simulation }) {
      if (served) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const player = session.player
        const input = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {}, useStation() {},
          useChest: cell => { session.chest = cell } })
        const use = (x: number, y: number, z: number, h: number) => {
          const eye = player.eye, target = point(x, y + h, z)
          player.pose.yaw = headingTo(eye, target)
          player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
          input.step({ mine: false, place: true, force: false, interact: true }, .25)
        }
        player.teleport({ position: point(-10, 1, 0), yaw: 0, pitch: 0 })
        use(-10, 1, -2, .5)
        session.moveChest(INVENTORY_SIZE, 0)
        session.closeChest()
        player.teleport({ position: point(5, 1, -1), yaw: 0, pitch: 0 })
        use(3, 1, 0, .99)
        use(3, 2, 1, .2)
      }
      return { form: String(p.configuration.get('Kapellendach')), tischlicht: world.read(...p.world(3, 2, 1)) === B.LitGuestWick,
        serviert: world.read(...p.world(3, 2, 0)) === B.ServedPilgrimBowl,
        vorrat: world.chests.read(p.world(-10, 1, -2)).count(B.PilgrimBowl) }
    },
    views: [
      { ...day, name: 'passhaus', eye: point(-5, 22, 27), target: point(0, 5, 0) },
      { ...day, name: 'talseite', eye: point(22, 10, -25), target: point(0, 3.8, 0) },
      { ...day, name: 'pforte', eye: point(-6, 3.5, 18), target: point(0, 3.5, 8) },
      { ...day, name: 'stube', eye: point(4.7, 3.4, 3.6), target: point(-3, 2, -.2) },
      { ...day, name: 'kueche', eye: point(-7.3, 3.1, 2.4), target: point(-10.2, 2.1, -2.5) },
      { ...day, name: 'andacht', eye: point(7.5, 3, 2.7), target: point(12.1, 2.8, 0) },
      { ...day, name: 'platz', eye: point(4.7, 3.1, -1.5), target: point(2.9, 2.15, .55) },
    ],
  }
})
