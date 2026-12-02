import { expect } from 'vitest'
import { InteractionSystem } from '../../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../../src/game/island-simulation'
import { headingTo } from '../../src/game/npcs/npc-walker'
import { Session } from '../../src/game/session'
import { architectureStates } from '../../src/world/architecture-blocks'
import { chunkOf, type Vec3 } from '../../src/world/grid'
import { World } from '../../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

/** Load real island columns and start on the last section of the public approach. */
export function alpineVisit(seed: string, id: string) {
  const world = new World('visit', seed, [], undefined, true, undefined, 768, 'oval')
  const site = world.terrain.prefabs.find(p => p.design.id === id)!
  const trail = world.terrain.accessRoutes.find(r => r.name === site.design.name)!
  expect(trail.path.at(-1)).toEqual(site.accessPoints[0].at)
  for (let z = chunkOf(site.minZ - 8); z <= chunkOf(site.maxZ + 8); z++) {
    for (let x = chunkOf(site.minX - 8); x <= chunkOf(site.maxX + 8); x++) {
      const column = world.terrain.generateColumn(x, z)
      world.acceptData(x, z, world.request(x, z).revision, column.data, column.oceanFloor, column.sections)
    }
  }
  const session = new Session(world.id, site.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const { player } = session
  const notices: string[] = [], tones: number[] = []
  const input = new InteractionSystem(session, { changed() {}, fireChanged() {}, useStation() {},
    notice: message => notices.push(message), resonated: (_, tone) => tones.push(tone), useChest: cell => { session.chest = cell } })
  const point = (x: number, y: number, z: number) => center(site.world(x, y, z))
  const read = (x: number, y: number, z: number) => world.read(...site.world(x, y, z))
  function walk(to: Vec3) {
    const pos = player.pose.position
    const gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
    for (let tick = 0; tick < 480 && gap() > .1; tick++) {
      player.pose.yaw = headingTo(pos, to)
      player.step({ forward: .85, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    }
    player.stopHorizontal()
    for (let i = 0; i < 16; i++) player.step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
    expect(gap(), `blocked at ${pos} on the way to ${to}`).toBeLessThan(.12)
    expect(Math.abs(pos[1] - to[1]), `feet at ${pos}, expected ${to}`).toBeLessThan(.55)
  }
  function act(x: number, y: number, z: number, aimHeight = .5, mine = false) {
    const target = point(x, y + aimHeight, z), eye = player.eye
    player.pose.yaw = headingTo(eye, target)
    player.pose.pitch = Math.atan2(target[1] - eye[1], Math.hypot(target[0] - eye[0], target[2] - eye[2]))
    input.step({ mine, place: !mine, force: false, interact: true }, .3, site.world(x, y, z))
  }
  const approach = trail.path.slice(-4).map(([x, y, z]) => {
    const stair = architectureStates.get(world.read(x, y + 1, z))?.block.form === 'stairs'
    return center([x, y + (stair ? 2 : 1), z])
  })
  player.teleport({ position: [...approach[0]], yaw: 0, pitch: 0 })
  for (const step of approach.slice(1)) walk(step)
  return { site, session, notices, tones, point, read, walk, act, depart() { for (const step of [...approach].reverse()) walk(step) } }
}
