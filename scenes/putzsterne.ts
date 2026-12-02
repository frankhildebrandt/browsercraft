import { facadeTileAt, plasterSealAt, plasterStations } from '../src/blocks/families/plaster-stencils'
import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block as B } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(params => {
  const seed = params.choice('insel', '9', ['9', '6'])
  const solved = params.choice('band', 'geschlossen', ['geschlossen', 'geprüft']) === 'geprüft'
  const island = { seed: 'alpen:Serainas Kalk ' + seed + '~reich', width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(p => p.design.id === 'alpen-putzsterne')!
  const floor = Number(p.configuration.get('Erdgeschosslage'))
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y + floor, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z), initial = Number(p.configuration.get('Wendeschablonen'))
  const day = { time: seed === '9' ? 65 : 123, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { fachOffen: solved, gewendeteFelder: solved ? 0 : initial },
    build({ world, simulation }) {
      if (solved) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const player = session.player, input = new InteractionSystem(session)
        function use(from: Vec3, target: Vec3) {
          player.teleport({ position: from, yaw: 0, pitch: 0 })
          const eye = player.eye
          player.pose.yaw = headingTo(eye, target)
          player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
          input.step({ mine: false, place: true, force: false, interact: true }, .25)
        }
        const stands = [point(-4, 1, 2), point(4, 1, 0), point(2, 1, -7)]
        for (const [i, { at: [x, y, z] }] of plasterStations.entries()) {
          if (initial & (1 << i)) use(stands[i], point(x, y + .5, z))
        }
        const [x, y, z] = plasterSealAt
        use(point(x, 1, 9), point(x, y + .5, z))
      }
      const mask = plasterStations.reduce((sum, { tile }, i) => {
        const [x, y, z] = facadeTileAt(i)
        return sum + ((world.read(...p.world(x, y + floor, z)) - tile) << i)
      }, 0)
      return { form: String(p.configuration.get('Hausform')), fachOffen: world.read(...p.world(-5, 1 + floor, 7)) === B.Air, gewendeteFelder: mask }
    },
    views: [
      { ...day, name: 'haus', eye: point(15, 10.8, 24.5), target: point(0, 6, 0) },
      { ...day, name: 'dach', eye: point(-19, 17, -25), target: point(0, 6, -2) },
      { ...day, name: 'tor', eye: point(-5.4, 4.6, 19), target: point(.5, 4.1, 6) },
      { ...day, name: 'stube', eye: point(-2.6, 2.65, 2.5), target: point(-6.3, 2.5, -.8) },
      { ...day, name: 'suler', eye: point(2.1, 3.2, 6.3), target: point(1.7, 2.8, -8) },
      { ...day, name: 'scheune', eye: point(3.9, 3.15, -5.25), target: point(-1.3, 2.9, -9.2) },
      { ...day, name: 'sternband', eye: point(-4.8, 2.9, 10.7), target: point(-5, 2.62, 7) },
    ],
  }
})
