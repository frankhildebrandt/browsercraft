import { cleatAt, reelAt, shutterAt } from '../src/blocks/families/rescue-line'
import { InteractionSystem } from '../src/game/interaction'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const lot = parameters.integer('lot', 1, 0, 1000)
  const signal = parameters.choice('signal', 'eingeholt', ['eingeholt', 'gesetzt', 'erwidert'])
  const island = { seed: `kelpkueste:Miras Lot ${lot}~normal`, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const p = terrain.prefabs.find(p => p.design.id === 'kelp-ray-house')
  if (!p) throw new Error(`Kein Rochenhaus auf ${island.seed}`)
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: 160, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'standard', detailDistance: 6,
    chunks: { x: [Math.max(chunkOf(terrain.minX), cx - 3), Math.min(chunkOf(terrain.maxX), cx + 3)],
      z: [Math.max(chunkOf(terrain.minZ), cz - 3), Math.min(chunkOf(terrain.maxZ), cz + 3)] },
    expected: { galerieTrocken: true, seescheibe: true, aussenwasser: true, mast: signal, fachOffen: signal === 'erwidert' },
    build(scene) {
      const { world, simulation } = scene
      scene.advance(120)
      if (signal !== 'eingeholt') {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const input = new InteractionSystem(session)
        const pull = (from: Vec3, cell: Vec3, h: number) => {
          session.player.teleport({ position: point(...from), yaw: 0, pitch: 0 })
          const eye = session.player.eye, target = point(cell[0], cell[1] + h, cell[2])
          session.player.pose.yaw = headingTo(eye, target)
          session.player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
          input.step({ mine: false, place: true, force: false, interact: true }, .25, p.world(...cell))
        }
        pull([0, -5, 5], reelAt, .5)
        scene.advance(60)
        if (signal === 'erwidert') pull([1, 1, 15], cleatAt, .5)
      }
      scene.advance(60)
      const at = (x: number, y: number, z: number) => world.read(...p.world(x, y, z))
      return { anker: [p.x, p.y, p.z].join(' / '), bauform: [...p.configuration.values()].join(' · '),
        galerieTrocken: at(0, -4, 9) === Block.Air, seescheibe: at(0, -4, 10) === Block.ClearBasaltWindow + p.rotation % 2,
        aussenwasser: at(0, -4, 11) === Block.Water,
        mast: at(0, 3, 15) === Block.SeaBeacon ? 'erwidert' : at(0, 3, 15) === Block.SignalBall ? 'gesetzt' : 'eingeholt',
        fachOffen: at(...shutterAt) === Block.Air }
    },
    views: [
      { ...day, name: 'rochen', eye: point(10, 23, 31), target: point(0, 4, -1) },
      { ...day, name: 'flossenschlag', eye: point(-9, 28, -25), target: point(0, 5, -2) },
      { ...day, name: 'anleger', eye: point(4, 4, -21), target: point(0, 4, -5) },
      { ...day, name: 'wachstube', eye: point(2.8, 3.8, -8), target: point(-2.2, 3.25, -.3) },
      { ...day, name: 'galerie', eye: point(1.2, -3.12, 3.65), target: point(-.75, -3.65, 9.4) },
      { ...day, name: 'tangfenster', eye: point(-.15, -3.35, 8.3), target: point(-3, -5.7, 15) },
      { ...day, name: 'tauchgang', eye: point(-7.3, -4.3, 16.8), target: point(-1.4, -3.6, 8.2) },
      { ...day, name: 'boje', eye: point(-4.5, 3.3, 10.8), target: point(.1, 1.65, 15.6) },
    ],
  }
})
