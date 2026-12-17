import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [2, 109, 106] as const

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
  const seed = examples[parameters.integer('variante', 0, 0, 2)]
  const island = { seed: `steppe:Viertore ${seed}~reich`, biome: 'steppe', width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'court-8')
  if (!p) throw new Error('Der Hof der vier Tore fehlt auf dieser Insel.')
  const rearShut = p.configuration.get('Verschluss') === 'Hintertor'
  const eastShut = p.configuration.get('Verschluss') === 'Osttor'
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const eye = at(p.width + 8, 6, p.length + 10)
  eye[1] = Math.max(eye[1], terrain.surface(Math.floor(eye[0]), Math.floor(eye[2])) + 5)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, durchgang: true, westtor: true, osttor: true, fund: true, rueckweg: true },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      const entrance: Vec3 = [x + .5, ground + 1, z + .5]
      const door = at(0, 1, p.length)
      const center = at(0, 1, 0)
      const far = at(0, 1, -p.length + Number(rearShut))
      player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
      const arrived = bodyClear(entrance, world.read) && walkTo(player, door) && walkTo(player, center)
      const through = arrived && walkTo(player, far) &&
        (!rearShut || world.read(...p.world(0, 1, -p.length)) !== Block.Air) && walkTo(player, center)
      const west = through && walkTo(player, at(-p.width, 1, 0)) && walkTo(player, center)
      const eastCell = p.world(p.width, 1, 0)
      const east = eastShut
        ? world.read(...eastCell) !== Block.Air
        : walkTo(player, at(p.width, 1, 0)) && walkTo(player, center)
      const chest = p.chests[0]
      const stocked = west && walkTo(player, at(0, 1, 2))
      if (stocked) {
        const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
          fireChanged: () => {}, useChest: cell => { session.chest = cell } })
        const [px, py, pz] = player.eye
        const dx = chest.at[0] + .5 - px, dz = chest.at[2] + .5 - pz
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(chest.at[1] + .35 - py, Math.hypot(dx, dz))
        action.step({ mine: false, place: true, force: false, interact: true }, .25, chest.at)
      }
      const found = Boolean(session.chestView?.slots.some(stack => stack?.id === Item.CopperIngot))
      const back = walkTo(player, door) && walkTo(player, entrance)
      return {
        zugang: arrived, durchgang: through, westtor: west, osttor: east, fund: found, rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'hof', eye, target: at(0, 2, 0), time: 150, weather: 'clear' },
      { name: 'lager', eye: at(-1.2, 2.4, 4.2), target: at(2, 1.2, 2), time: 168, weather: 'clear' },
    ],
  }
})
