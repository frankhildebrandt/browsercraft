import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [
  ['steppe', 35],
  ['steppe', 109],
  ['kronenfall', 77],
] as const

/** Follow the gallery paving without stepping into the pool. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .21 &&
    Math.abs(player.pose.position[1] - y) < .15
  for (let t = 0; t < 800 && !arrived(); t++) {
    player.step({ forward: .83, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, 2)]
  const island = { seed: `${biome}:Schattiger Innenhof ${seed}~reich`, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'court-1')
  if (!p) throw new Error('Der schattige Innenhof fehlt auf dieser Insel.')
  const site = p
  const outerZ = Number(p.configuration.get('Hoflänge'))
  const outerX = Number(p.configuration.get('Hofbreite'))
  const doorX = Number(p.configuration.get('TürX'))
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const salonZ = Number(p.configuration.get('SalonZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const rooms = Number(p.configuration.get('Räume'))
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const sideDoors: { x: number; z: number }[] = []
  for (const x of [-3, 3]) {
    for (let z = -outerZ; z <= outerZ; z++) {
      if (p.writtenBlock(p.world(x, 2, z)) !== Block.Air) continue
      const lower = p.writtenBlock(p.world(x, 1, z))
      const gate = lower !== undefined && lower >= Block.OakGate && lower < Block.OakGate + 4
      const seat = p.writtenBlock(p.world(Math.sign(x) * (outerX - 1), 1, z)) === Block.WoodenSeat
      const store = x === doorX && z === doorZ
      if ((lower === Block.Air || gate) && (seat || store)) sideDoors.push({ x, z })
    }
  }
  const eye = at(0, 16, outerZ + 7)
  eye[1] = Math.max(eye[1], terrain.surface(Math.floor(eye[0]), Math.floor(eye[2])) + 8)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, kammern: rooms, torGeoeffnet: sealed, fund: true, leuchtmoos: true, rueckweg: true },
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
      function use(cell: Vec3, height: number) {
        aim(cell, height)
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      const [{ at: [x, ground, z] }] = p.accessPoints
      const entrance: Vec3 = [x + .5, ground + 1, z + .5]
      const portal = at(0, 1, outerZ)
      const landing = at(0, 1, outerZ - 2)
      player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
      const arrived = bodyClear(entrance, world.read) && walkTo(player, portal) && walkTo(player, landing) &&
        walkTo(player, at(2, 1, outerZ - 2))
      let visited = 0
      let opened = false
      let found = false
      function openGate(localX: number, localZ: number) {
        const gate = site.world(localX, 1, localZ)
        use(gate, .65)
        return architectureStates.get(world.read(...gate))?.open === true
      }
      function takeChest() {
        use(site.chests[0].at, .35)
        return Boolean(session.chestView?.slots.some(stack => stack?.id === Item.SilverIngot))
      }
      for (const sign of [1, -1] as const) {
        if (sign < 0 && (!walkTo(player, at(2, 1, outerZ - 2)) || !walkTo(player, landing) ||
          !walkTo(player, at(-2, 1, outerZ - 2)))) continue
        for (const door of sideDoors.filter(entry => Math.sign(entry.x) === sign)) {
          const store = door.x === doorX && door.z === doorZ
          if (!walkTo(player, at(sign * 2, 1, door.z))) continue
          if (store && sealed) opened = openGate(door.x, door.z)
          const inside = store
            ? walkTo(player, at(standX, 1, standZ))
            : walkTo(player, at(door.x + sign, 1, door.z))
          if (!inside) continue
          visited++
          if (store) found = takeChest()
          walkTo(player, at(sign * 2, 1, door.z))
        }
      }
      if (walkTo(player, at(-2, 1, salonZ + 1)) && walkTo(player, at(0, 1, salonZ + 1))) {
        if (doorX === 0 && sealed) opened = openGate(0, salonZ)
        const salon = doorX === 0 ? at(standX, 1, standZ) : at(0, 1, salonZ - 2)
        if (walkTo(player, salon)) {
          visited++
          if (doorX === 0) found = takeChest()
          walkTo(player, at(0, 1, salonZ + 1))
        }
      }
      const back = arrived && walkTo(player, at(-2, 1, salonZ + 1)) && walkTo(player, at(-2, 1, outerZ - 2)) &&
        walkTo(player, landing) && walkTo(player, portal) && walkTo(player, entrance)
      const moss = world.read(...p.world(1, 1, 0))
      return {
        zugang: arrived, kammern: visited, torGeoeffnet: opened, fund: found,
        leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'hof', eye, target: at(0, 1, 0), time: 156, weather: 'clear' },
      { name: 'fund', eye: at(doorX === 0 ? 0 : doorX - Math.sign(doorX), doorX === 0 ? 2.2 : 2.4,
        doorX === 0 ? doorZ - 1 : doorZ),
        target: at(chestX, 1.6, chestZ), time: 172, weather: 'clear' },
    ],
  }
})
