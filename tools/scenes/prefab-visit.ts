import { blocks } from '../../src/blocks/catalog'
import { InteractionSystem } from '../../src/game/interaction'
import { SIMULATION_STEP, type IslandSimulation } from '../../src/game/island-simulation'
import { headingTo } from '../../src/game/npcs/npc-walker'
import { Session } from '../../src/game/session'
import type { Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'

export const cellCenter = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

/** Drive the ordinary collect-mode controller from the last signed trail segment to a prefab and back. */
export class PrefabVisit {
  readonly session: Session
  readonly input: InteractionSystem
  readonly approach: Vec3[]

  constructor(readonly site: IslandPrefab, simulation: IslandSimulation) {
    const world = simulation.world
    this.session = new Session(world.id, site.design.name, world.seed, 'collect', undefined, simulation)
    this.input = new InteractionSystem(this.session)
    const trail = world.terrain.accessRoutes.find(r => r.name === site.design.name
      && r.path.at(-1)?.every((v, axis) => v === site.accessPoints[0]?.at[axis]))
    if (!trail) throw new Error('Der ausgeschilderte Weg erreicht den Eingang nicht.')
    this.approach = trail.path.slice(-5).map(([x, y, z]) => {
      const raised = blocks[world.read(x, y + 1, z)]?.solid
      return cellCenter([x, y + (raised ? 2 : 1), z])
    })
    this.session.player.teleport({ position: [...this.approach[0]], yaw: 0, pitch: 0 })
  }

  point(x: number, y: number, z: number) { return cellCenter(this.site.world(x, y, z)) }

  walk(to: Vec3) {
    const player = this.session.player, pos = player.pose.position
    const gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
    for (let tick = 0; tick < 480 && gap() > .1; tick++) {
      player.pose.yaw = headingTo(pos, to)
      player.step({ forward: .85, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    }
    player.stopHorizontal()
    for (let i = 0; i < 16; i++) player.step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    if (gap() > .13 || Math.abs(pos[1] - to[1]) > .66) throw new Error(`Weg blockiert bei ${pos}, Ziel ${to}.`)
  }

  use(x: number, y: number, z: number, height = .5) {
    const player = this.session.player, target = this.point(x, y + height, z)
    const eye = player.eye
    player.pose.yaw = headingTo(eye, target)
    player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
    this.input.step({ mine: false, place: true, force: false, interact: true }, .25, this.site.world(x, y, z))
  }
}
