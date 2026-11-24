import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import type { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

const examples = [['perlenlagune', 0], ['suedsee', 20], ['perlenlagune', 26]] as const

/** Walk to the next landing without jumping or entering the channel. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .17 &&
    Math.abs(player.pose.position[1] - y) < .13
  for (let t = 0; t < 260 && !arrived(); t++) {
    player.step({ forward: .75, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, 2)]
  const open = parameters.choice('schieber', 'offen', ['offen', 'geschlossen']) === 'offen'
  const island = { seed: `${biome}:Pumpenhaus ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'shore-tower-1')
  if (!p) throw new Error('Das Pumpenhaus fehlt auf dieser Insel.')
  const rear = p.length - 2, front = -p.length - 2
  const side = p.configuration.get('Ablassseite') === 'Links' ? -1 : 1
  const drain = side * (p.width - 1)
  const course = p.configuration.get('Wasserlauf')
  const twin = course === 'Doppelbecken'
  const compactView = course === 'Offene Rinne'
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, vorrat: true, wartungsweg: true, anfangsTrocken: true, schieberOffen: open, lichtsignal: open,
      beckenGefuellt: open, zweitesBeckenGefuellt: open && twin, arbeitsraumTrocken: true },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      player.teleport({ position: [x + .5, ground + 1, z + .5], yaw: 0, pitch: 0 })
      const approach = walkTo(player, at(0, 1, front + .5))
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      function use(cell: Vec3, height: number) {
        const [x, y, z] = player.eye
        const dx = cell[0] + .5 - x, dz = cell[2] + .5 - z
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(cell[1] + height - y, Math.hypot(dx, dz))
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      const [chest] = p.chests
      if (walkTo(player, at(0, 1, rear - 1))) use(chest.at, .34)
      const service = walkTo(player, at(0, 1, rear + 1.4)) && walkTo(player, at(drain - side, 1, rear + 1.4))
      const water = (x: number, y: number, z: number) => waterStrength(world.voxelAt(...p.world(x, y, z)))
      const dry = water(drain, -2, rear + 3) === 0
      const valve = p.world(drain, 1, rear)
      if (open && service) use(valve, .66)
      scene.advance(680)
      const valveBlock = world.baseAt(...valve)
      return { zugang: approach, vorrat: Boolean(session.chestView?.slots.some(stack => stack?.id === Block.RopeCoil)),
        wartungsweg: service, anfangsTrocken: dry, schieberOffen: valveBlock === Block.OpenSalternValve, lichtsignal: Boolean(blocks[valveBlock]?.light),
        beckenGefuellt: water(drain, -2, rear + 3) > 0, zweitesBeckenGefuellt: twin && water(drain, -2, rear + 6) > 0,
        arbeitsraumTrocken: [front, -2, rear, rear + 1].every(row => water(0, 1, row) === 0),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'pumpenhaus', eye: at(side * (compactView ? 5.5 : 11), 8.5, rear + (compactView ? 9.3 : 11)),
        target: at(side * 1.3, 1.65, rear + .2),
        time: 150, weather: 'clear' },
      { name: 'ablass', eye: at(drain + side * (twin ? 2.5 : 3.5), twin ? 8.5 : 5.25, rear + (twin ? 8.4 : 7.5)),
        target: at(drain, -.3, rear + (twin ? 3.25 : 2.5)),
        time: 160, weather: 'clear' },
      { name: 'arbeitsraum', eye: at(.2, 2.65, front), target: at(-side * 1.8, 1.9, rear - .8),
        time: 182, weather: 'clear' },
    ],
  }
})
