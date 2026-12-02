import { expect } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { headingTo } from '../src/game/npcs/npc-walker'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

/** Begin on the last stretch of the generated island trail and keep the same walking player for the visit. */
export function prefabVisitor(seed: string, id: string) {
  const world = new World('visit', seed, [], undefined, true, undefined, 768, 'oval')
  const site = world.terrain.prefabs.find(p => p.design.id === id)!
  const trail = world.terrain.accessRoutes.find(r => r.name === site.design.name)!
  expect(trail.path.at(-1)).toEqual(site.accessPoints[0].at)
  for (let cz = chunkOf(site.minZ - 10); cz <= chunkOf(site.maxZ + 10); cz++) {
    for (let cx = chunkOf(site.minX - 10); cx <= chunkOf(site.maxX + 10); cx++) {
      const col = world.terrain.generateColumn(cx, cz)
      world.acceptData(cx, cz, world.request(cx, cz).revision, col.data, col.oceanFloor, col.sections)
    }
  }
  const session = new Session(world.id, site.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const notices: string[] = []
  const use = new InteractionSystem(session, {
    changed() {}, useStation() {}, fireChanged() {}, notice: msg => notices.push(msg),
  })
  const player = session.player
  const point = (x: number, y: number, z: number) => center(site.world(x, y, z))
  const read = (x: number, y: number, z: number) => world.read(...site.world(x, y, z))
  const approach = trail.path.slice(-5).map(([x, y, z]) => {
    const tread = architectureStates.get(world.read(x, y + 1, z))?.block.form === 'stairs'
    return center([x, y + 1 + Number(tread), z])
  })
  player.teleport({ position: [...approach[0]], yaw: 0, pitch: 0 })

  function walk(to: Vec3) {
    const pos = player.pose.position
    const gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
    for (let tick = 0; tick < 600 && gap() > .1; tick++) {
      player.pose.yaw = headingTo(pos, to)
      player.step({ forward: .82, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    }
    player.stopHorizontal()
    for (let tick = 0; tick < 16; tick++) player.step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    expect(gap(), `blocked at ${pos} on the way to ${to}`).toBeLessThan(.12)
    expect(Math.abs(pos[1] - to[1]), `feet at ${pos}, expected ${to}`).toBeLessThan(.65)
  }
  function interact(x: number, y: number, z: number, aimHeight = .5) {
    const target = point(x, y + aimHeight, z), eye = player.eye
    player.pose.yaw = headingTo(eye, target)
    player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
    use.step({ mine: false, place: true, force: false, interact: true }, .25, site.world(x, y, z))
  }
  return { world, site, session, notices, point, read, approach, walk, interact }
}
