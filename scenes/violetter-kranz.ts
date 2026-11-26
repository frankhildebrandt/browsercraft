import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { sampleLot } from '../src/world/prefabs/island/definitions/field/landmarks/violetter-kranz'
import { defineScene } from '../tools/scenes/scene'

const examples = [
  ['steppe', 2],
  ['steppe', 24],
] as const

/** Walk the ring street into the citadel and stop at the chest. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const distance = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z)
  const arrived = () => distance() < .28 && Math.abs(player.pose.position[1] - y) < .55
  let best = distance()
  for (let t = 0; t < 4000 && !arrived(); t++) {
    player.step({ forward: .72, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    const current = distance()
    if (current > best + .04 && best < .4) break
    best = Math.min(best, current)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, 1)]
  const island = { seed: `${biome}:Violetter Kranz ${seed}~reich`, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'violet-ring-city')
  if (!p) throw new Error('Der violette Kranz fehlt auf dieser Insel.')
  const site = p
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const [{ at: [ax, , az] }] = p.accessPoints
  let fromZ = doorZ + 1
  for (let z = doorZ; z <= doorZ + 20; z++) for (const x of [-1, 0, 1]) {
    const [wx, , wz] = p.world(x, 0, z)
    if (wx === ax && wz === az) fromZ = z
  }
  const eye = at(Math.round(doorZ * .45), standY + 70, Math.round(doorZ * .72))
  eye[1] = Math.max(eye[1], terrain.surface(Math.floor(eye[0]), Math.floor(eye[2])) + 40)
  const half = Number(p.configuration.get('Grösse')) / 2
  const lot = sampleLot(half)
  return {
    island, detailDistance: 20,
    chunks: { x: [chunkOf(p.minX), chunkOf(p.maxX)], z: [chunkOf(p.minZ), chunkOf(p.maxZ)] },
    expected: {
      zugang: true, tor: true, torGeoeffnet: sealed, fund: true, leuchtmoos: true, rueckweg: true,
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
        return Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Opal))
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
      let arrived = bodyClear(entrance, world.read)
      let opened = false
      const stepY = (z: number) => {
        if (z < doorZ + 2) return 1
        const stair = doorZ + 3 - z
        const ground = Math.min(p.ground(-1, z), p.ground(0, z), p.ground(1, z)) + 1
        return Math.max(stair, ground)
      }
      for (let step = fromZ; step >= standZ && arrived; step--) {
        if (sealed && step === doorZ) opened = openGate(0, 1, doorZ)
        arrived = go(at(0, stepY(step), step))
      }
      if (arrived) arrived = go(at(standX, standY, standZ))
      const found = arrived && takeChest()
      let back = arrived
      for (let index = route.length - 2; index >= 0 && back; index--) back = walkTo(player, route[index])
      back &&= walkTo(player, entrance)
      const moss = world.read(...p.world(1, 2, 4))
      return {
        zugang: route.length > 2, tor: arrived, torGeoeffnet: opened, fund: found,
        leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'kranz', eye, target: at(0, standY + 8, 0), time: 150, weather: 'clear' },
      { name: 'haeuser', eye: at(lot.x - 14, 20, lot.z + lot.size + 18),
        target: at(lot.x + 8, 11, lot.z + 5), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
