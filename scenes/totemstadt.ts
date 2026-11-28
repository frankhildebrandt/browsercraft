import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block, Item } from '../src/world/block-ids'
import { SIZE, chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [
  ['steppe', 17],
  ['steppe', 30],
] as const

/** Walk the avenue. Each step may cross a full block, so the budget is longer than a hut. */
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
  const island = { seed: `${biome}:Totemstadt ${seed}~reich`, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'totem-city')
  if (!p) throw new Error('Die Totemstadt fehlt auf dieser Insel.')
  const site = p
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const mossX = Number(p.configuration.get('MoosX'))
  const mossY = Number(p.configuration.get('MoosY'))
  const mossZ = Number(p.configuration.get('MoosZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const chunkWindow = (center: number, min: number, max: number): [number, number] => [
    Math.max(Math.ceil(min / SIZE), center - 6), Math.min(Math.floor((max + 1) / SIZE) - 1, center + 6),
  ]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const eye = at(-5, 10, 50)
  return {
    island, detailDistance: 8, chunks: {
      x: chunkWindow(cx, terrain.minX, terrain.maxX), z: chunkWindow(cz, terrain.minZ, terrain.maxZ),
    },
    expected: {
      zugang: true, tor: true, torGeoeffnet: sealed, fund: true, ratshaus: true, leuchtmoos: true, rueckweg: true,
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
      const route: Vec3[] = []
      function go(cell: Vec3) {
        const ok = walkTo(player, cell)
        if (ok) route.push(cell)
        return ok
      }
      const entrance = at(0, 1, 47)
      player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
      let arrived = bodyClear(entrance, world.read)
      let opened = false
      if (arrived && sealed) opened = openGate(0, 1, 46)
      for (let z = 46; z >= 4 && arrived; z--) arrived = go(at(0, 1, z))
      const avenue = arrived
      if (arrived) arrived = go(at(standX, standY, standZ))
      const found = arrived && takeChest()
      for (let z = standZ - 1; z >= -19 && arrived; z--) arrived = go(at(0, 1, z))
      const council = arrived && world.read(...p.world(0, 0, -19)) === Block.CedarBoards
      let back = council
      for (let index = route.length - 2; index >= 0 && back; index--) back = walkTo(player, route[index])
      back &&= walkTo(player, entrance)
      const moss = world.read(...p.world(mossX, mossY, mossZ))
      return {
        zugang: route.length > 2, tor: avenue, torGeoeffnet: opened, fund: found, ratshaus: council,
        leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'stadt', eye, target: at(1, 6, -8), time: 205, weather: 'clear' },
      { name: 'gasse', eye: at(2, 3, 27), target: at(-2, 6, -12), time: 180, weather: 'clear' },
    ],
  }
})
