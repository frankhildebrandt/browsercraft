import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [
  ['steppe', 29],
  ['savanne', 55],
  ['kronenfall', 57],
] as const

/** Follow the hedge passage and stop once the body has passed the landing. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const distance = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z)
  const arrived = () => distance() < .28 && Math.abs(player.pose.position[1] - y) < .55
  let best = distance()
  for (let t = 0; t < 900 && !arrived(); t++) {
    player.step({ forward: .72, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    const current = distance()
    if (current > best + .04 && best < .4) break
    best = Math.min(best, current)
  }
  player.stopHorizontal()
  return arrived()
}

/** The passage sits inside the hedge, never on the wall. */
function gapX(pattern: string | number | undefined, level: number, half: number) {
  if (pattern === 'Links') return 1 - half
  if (pattern === 'Rechts') return half - 1
  if (pattern === 'Mitte') return 0
  return level % 2 === 0 ? half - 1 : 1 - half
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, 2)]
  const island = { seed: `${biome}:Verwildertes Beetlabyrinth ${seed}~reich`, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'garden-5')
  if (!p) throw new Error('Das verwilderte Beetlabyrinth fehlt auf dieser Insel.')
  const site = p
  const half = Number(p.configuration.get('Halb'))
  const count = Number(p.configuration.get('Hecken'))
  const way = p.configuration.get('Gang')
  const doorX = Number(p.configuration.get('TürX'))
  const doorY = Number(p.configuration.get('TürY'))
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const eye = at(half + 8, 16, 12)
  eye[1] = Math.max(eye[1], terrain.surface(Math.floor(eye[0]), Math.floor(eye[2])) + 8)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: {
      zugang: true, hecken: count, torGeoeffnet: sealed, fund: true, leuchtmoos: true, rueckweg: true,
    },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      function aim(cell: Vec3, height: number) {
        const [px, py, pz] = player.eye
        const dx = cell[0] + .5 - px, dz = cell[2] + .5 - pz
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(cell[1] + height - py, Math.hypot(dx, dz))
      }
      function openGate(localX: number, localY: number, localZ: number) {
        const gate = site.world(localX, localY, localZ)
        aim(gate, .65)
        action.step({ mine: false, place: true, force: false, interact: true }, .25, gate)
        return architectureStates.get(world.read(...gate))?.open === true
      }
      function takeChest() {
        aim(site.chests[0].at, .35)
        action.step({ mine: false, place: true, force: false, interact: true }, .25, site.chests[0].at)
        return Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Axe))
      }
      const [{ at: [x, ground, z] }] = p.accessPoints
      const entrance: Vec3 = [x + .5, ground + 1, z + .5]
      const route: Vec3[] = []
      function go(cell: Vec3) {
        const ok = walkTo(player, cell)
        if (ok) route.push(cell)
        return ok
      }
      function slide(from: number, to: number, z: number) {
        const sign = Math.sign(to - from)
        let lane = from
        let ok = true
        while (ok && lane !== to) {
          lane += sign
          ok = go(at(lane, 1, z))
        }
        return ok
      }
      player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
      let arrived = bodyClear(entrance, world.read) && go(at(0, 1, 6)) && go(at(0, 1, 5))
      let opened = false
      let passed = 0
      let lane = 0
      for (let level = 0; level < count && arrived; level++) {
        const hedge = 4 - 2 * level
        const gap = gapX(way, level, half)
        arrived = slide(lane, gap, hedge + 1)
        if (arrived && sealed && hedge === doorZ) opened = openGate(doorX, doorY, doorZ)
        if (!arrived || !go(at(gap, 1, hedge)) || !go(at(gap, 1, hedge - 1))) {
          arrived = false
          break
        }
        lane = gap
        passed++
      }
      const found = arrived && go(at(standX, standY, standZ)) && takeChest()
      let back = found
      for (let index = route.length - 2; index >= 0 && back; index--) back = walkTo(player, route[index])
      back &&= walkTo(player, entrance)
      const moss = world.read(...p.world(1, 1, 4))
      return {
        zugang: route.length > 1, hecken: passed, torGeoeffnet: opened, fund: found,
        leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'hecke', eye, target: at(0, 2, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1), target: at(chestX, chestY + .6, chestZ),
        time: 168, weather: 'clear' },
    ],
  }
})
