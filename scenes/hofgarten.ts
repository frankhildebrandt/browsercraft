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
  ['steppe', 5],
  ['kronenfall', 4],
  ['kronenfall', 21],
] as const

/** Stay on the gravel cross so the beds are not trampled. */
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
  const island = { seed: `${biome}:Hofgarten ${seed}~reich`, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'garden-7')
  if (!p) throw new Error('Der Hofgarten fehlt auf dieser Insel.')
  const site = p
  const outerZ = Number(p.configuration.get('Hoflänge'))
  const outerX = Number(p.configuration.get('Hofbreite'))
  const doorX = Number(p.configuration.get('TürX'))
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const northZ = Number(p.configuration.get('NordZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const rooms = Number(p.configuration.get('Räume'))
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const eye = at(0, 16, outerZ + 7)
  eye[1] = Math.max(eye[1], terrain.surface(Math.floor(eye[0]), Math.floor(eye[2])) + 8)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, wege: rooms, torGeoeffnet: sealed, fund: true, leuchtmoos: true, rueckweg: true },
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
      const center = at(0, 1, 0)
      player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
      const arrived = bodyClear(entrance, world.read) && walkTo(player, portal) && walkTo(player, center)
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
        return Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Shovel))
      }
      for (const sign of [1, -1] as const) {
        const store = doorX === sign * 3 && doorZ === 0
        if (store && sealed && walkTo(player, at(sign * 2, 1, 0))) opened = openGate(sign * 3, 0)
        if (!walkTo(player, at(sign * (outerX - 2), 1, 0))) continue
        visited++
        if (store) found = takeChest()
        walkTo(player, center)
      }
      const northDoor = northZ + 2
      if (doorX === 0 && sealed && walkTo(player, at(0, 1, northDoor + 1))) opened = openGate(0, northDoor)
      if (walkTo(player, at(0, 1, northZ))) {
        visited++
        if (doorX === 0) found = takeChest()
      }
      const back = arrived && walkTo(player, portal) && walkTo(player, entrance)
      const moss = world.read(...p.world(1, 1, 2))
      return {
        zugang: arrived, wege: visited, torGeoeffnet: opened, fund: found,
        leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'garten', eye, target: at(0, 1, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, 2.4, standZ === 0 ? 0 : standZ + 1),
        target: at(chestX, 1.6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
