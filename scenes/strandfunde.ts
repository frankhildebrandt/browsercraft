import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  fracht: [['suedsee', 24, 768], ['suedsee', 23, 512], ['suedsee', 47, 768]],
  floss: [['perlenlagune', 10, 768], ['mediterran', 27, 768], ['suedsee', 31, 768]],
} as const

/** Walk the landward board approach without crossing a break in the deck. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .2 &&
    Math.abs(player.pose.position[1] - y) < .13
  for (let t = 0; t < 260 && !arrived(); t++) {
    player.step({ forward: .8, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'floss', ['fracht', 'floss'])
  const variant = parameters.integer('variante', 0, 0, 2)
  const [biome, seed, width] = examples[kind][variant]
  const cargo = kind === 'fracht'
  const island = { seed: `${biome}:Strandfunde ${seed}~reich`, biome, width, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (cargo ? 'drift-3' : 'drift-7'))
  if (!p) throw new Error('Der Strandfund fehlt auf dieser Insel.')
  const side = p.configuration.get('Fundseite') === 'Links' ? -1 : 1
  const layout = p.configuration.get('Fundbild')
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const [{ at: chest }] = p.chests
  const row = cargo ? 0 : -1
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, trockeneBohlen: true, fund: true, rueckweg: true, getrennt: layout === 'Zwei Fragmente' },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      const start: Vec3 = [x + .5, ground + 1, z + .5]
      player.teleport({ position: [...start], yaw: 0, pitch: 0 })
      const stock = at(0, 1, row)
      const route = bodyClear(start, world.read) && walkTo(player, stock)
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      const [ex, ey, ez] = player.eye
      const dx = chest[0] + .5 - ex, dz = chest[2] + .5 - ez
      player.pose.yaw = Math.atan2(-dx, -dz)
      player.pose.pitch = Math.atan2(chest[1] + .32 - ey, Math.hypot(dx, dz))
      action.step({ mine: false, place: true, force: false, interact: true }, .25, chest)
      const contents = session.chestView?.slots ?? []
      return {
        zugang: route, trockeneBohlen: !world.submerged(...stock),
        fund: contents.some(stack => stack?.id === Block.RopeCoil) &&
          contents.some(stack => stack?.id === (cargo ? Item.CopperIngot : Item.Rod)),
        rueckweg: route && walkTo(player, start),
        getrennt: p.writtenBlock(p.world(0, 0, 1)) === undefined && p.writtenBlock(p.world(0, 0, 2)) !== undefined,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: kind, eye: at(side * 8, 6.3, p.length + 6.2), target: at(0, .55, .4), time: 148, weather: 'clear' },
      { name: 'fund', eye: at(-side * 1.75, 2.85, 1.7), target: [chest[0] + .5, chest[1] + .6, chest[2] + .5],
        time: 166, weather: 'clear' },
    ],
  }
})
