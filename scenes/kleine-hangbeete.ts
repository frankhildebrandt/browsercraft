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
  ['steppe', 8],
  ['savanne', 16],
  ['savanne', 5],
] as const

/** Follow the terrace paving and stop once the body has passed the landing. */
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

/** Match the builder: a switchback changes side on every terrace. */
function stairSide(climb: string | number | undefined, level: number) {
  if (climb === 'Links') return -1
  if (climb === 'Rechts') return 1
  return level % 2 === 0 ? 1 : -1
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, 2)]
  const island = { seed: `${biome}:Kleine Hangbeete ${seed}~reich`, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'garden-2')
  if (!p) throw new Error('Die kleinen Hangbeete fehlen auf dieser Insel.')
  const site = p
  const levels = Number(p.configuration.get('Ebenen'))
  const half = Number(p.configuration.get('Halb'))
  const climb = p.configuration.get('Treppe')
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
  const pathOf = (level: number) => stairSide(climb, level) * (half - 1)
  const edgeOf = (level: number) => 2 - 3 * level
  const eye = at(half + 8, levels + 10, 10)
  eye[1] = Math.max(eye[1], terrain.surface(Math.floor(eye[0]), Math.floor(eye[2])) + 8)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, ebenen: levels, torGeoeffnet: sealed, fund: true, leuchtmoos: true, rueckweg: true },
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
        useChest()
        return Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Hoe))
      }
      function useChest() {
        aim(site.chests[0].at, .35)
        action.step({ mine: false, place: true, force: false, interact: true }, .25, site.chests[0].at)
      }
      const [{ at: [x, ground, z] }] = p.accessPoints
      const entrance: Vec3 = [x + .5, ground + 1, z + .5]
      const route: Vec3[] = []
      function go(cell: Vec3) {
        const ok = walkTo(player, cell)
        if (ok) route.push(cell)
        return ok
      }
      player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
      const path0 = pathOf(0)
      let arrived = bodyClear(entrance, world.read) && go(at(0, 1, 2))
      let opened = false
      arrived &&= go(at(path0, 1, 2))
      let visited = 0
      let found = false
      for (let level = 0; level < levels && arrived; level++) {
        const edge = edgeOf(level)
        const feet = level + 1
        const path = pathOf(level)
        if (!go(at(path, feet, edge))) {
          arrived = false
          break
        }
        if (sealed && doorY === feet && !opened) opened = openGate(doorX, doorY, doorZ)
        if (!go(at(path, feet, edge - 1))) {
          arrived = false
          break
        }
        visited++
        if (doorY === feet) found = takeChest()
        if (level === levels - 1) break
        const next = pathOf(level + 1)
        const crossed = next === path || (go(at(path, feet, edge)) && go(at(next, feet, edge)) && go(at(next, feet, edge - 1)))
        if (!crossed || !go(at(next, feet + 1, edge - 3))) arrived = false
      }
      let back = arrived
      for (let index = route.length - 2; index >= 0 && back; index--) back = walkTo(player, route[index])
      back &&= walkTo(player, entrance)
      const moss = world.read(...p.world(0, 1, 1))
      return {
        zugang: route.length > 1, ebenen: visited, torGeoeffnet: opened, fund: found,
        leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'hang', eye, target: at(0, 2, -2), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.2, standZ + 1), target: at(chestX, chestY + .6, chestZ),
        time: 168, weather: 'clear' },
    ],
  }
})
