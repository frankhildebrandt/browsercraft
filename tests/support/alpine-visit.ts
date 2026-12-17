import { expect } from 'vitest'
import { architectureStates } from '../../src/world/architecture-blocks'
import { InteractionSystem } from '../../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../../src/game/island-simulation'
import { headingTo } from '../../src/game/npcs/npc-walker'
import { bodyIntersects, type Movement } from '../../src/game/player'
import { Session } from '../../src/game/session'
import { chunkOf, type Vec3 } from '../../src/world/grid'
import { World } from '../../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

/** Load natural terrain and walk from the final stretch of its signed approach. */
export function alpineVisit(seed: string, id: string) {
  const world = new World('alpine-visit', seed, [], undefined, true, undefined, 768, 'oval')
  const site = world.terrain.prefabs.find(p => p.design.id === id)!
  expect(site, id + ' on ' + seed).toBeDefined()
  const path = world.terrain.accessRoutes.find(r => r.name === site.design.name)!.path.slice(-6)
  expect(path.length).toBeGreaterThan(2)
  expect(path.at(-1)).toEqual(site.accessPoints[0].at)
  for (let cz = chunkOf(site.minZ - 10); cz <= chunkOf(site.maxZ + 10); cz++) {
    for (let cx = chunkOf(site.minX - 10); cx <= chunkOf(site.maxX + 10); cx++) {
      const { data, sections, oceanFloor } = world.terrain.generateColumn(cx, cz)
      world.acceptData(cx, cz, world.request(cx, cz).revision, data, oceanFloor, sections)
    }
  }
  const session = new Session(world.id, site.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const player = session.player
  const notices: string[] = []
  const input = new InteractionSystem(session, { changed() {}, fireChanged() {}, useStation() {},
    notice: m => notices.push(m), useChest: cell => { session.chest = cell } })
  const point = (x: number, y: number, z: number) => center(site.world(x, y, z))
  const read = (x: number, y: number, z: number) => world.read(...site.world(x, y, z))
  function step(input: Movement) {
    player.step(input, SIMULATION_STEP)
    session.island.advance(SIMULATION_STEP, cell => bodyIntersects(player.pose.position, cell))
  }
  function walk(to: Vec3) {
    const pos = player.pose.position
    const gap = () => Math.hypot(pos[0] - to[0], pos[2] - to[2])
    for (let i = 0; i < 600 && gap() > .1; i++) {
      player.pose.yaw = headingTo(pos, to)
      step({ forward: .85, strafe: 0, jump: false, fast: false, descend: false })
    }
    player.stopHorizontal()
    for (let i = 0; i < 16; i++) step({ forward: 0, strafe: 0, jump: false, fast: false, descend: false })
    expect(gap(), 'Blocked en route to ' + to + ' at ' + pos).toBeLessThan(.12)
    expect(pos[1], 'Feet en route to ' + to + ' at ' + pos).toBeCloseTo(to[1], 0)
  }
  function use(x: number, y: number, z: number, height = .5) {
    const eye = player.eye, aim = point(x, y + height, z)
    player.pose.yaw = headingTo(eye, aim)
    player.pose.pitch = Math.atan2(aim[1] - eye[1], Math.hypot(aim[0] - eye[0], aim[2] - eye[2]))
    input.aim()
    expect(input.hit?.cell, 'Target ' + [x, y, z]).toEqual(site.world(x, y, z))
    input.step({ mine: false, place: true, force: false, interact: true }, .25, site.world(x, y, z))
  }
  const approach = path.map(([x, y, z]) => {
    const stair = architectureStates.get(world.read(x, y + 1, z))?.block.form === 'stairs'
    return center([x, y + (stair ? 2 : 1), z])
  })
  expect(approach.length).toBeGreaterThan(2)
  player.teleport({ position: [...approach[0]], yaw: 0, pitch: 0 })
  approach.slice(1).forEach(walk)
  return { site, session, notices, point, read, walk, use, leave: () => [...approach].reverse().forEach(walk) }
}
