import { craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  markt: [['mediterran', 9], ['hafermark', 4], ['mediterran', 38]],
  stand: [['mediterran', 11], ['hafermark', 45], ['hafermark', 42]],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'markt', ['markt', 'stand'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, 2)]
  const market = kind === 'markt'
  const island = { seed: `${biome}:Landmarkt ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (market ? 'court-4' : 'court-2'))
  if (!p) throw new Error('Der Markt fehlt auf dieser Insel.')
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const scale = [...p.overview()].find(([, id]) => id === Block.MarketScale)?.[0]
  const chest = p.chests[0].at
  const floorY = p.y + 1
  const rotation = (p.rotation + (p.configuration.get('Anordnung') === 'Längsgasse' ? 3 : 0)) % 4
  const yaw = -p.rotation * Math.PI / 2
  const turn = -rotation * Math.PI / 2
  const side = [Math.cos(turn), -Math.sin(turn)]
  const front = [Math.sin(turn), Math.cos(turn)]
  const nextTo = ([x, y, z]: Vec3, height: number, across: number, ahead = 0): Vec3 =>
    [x + .5 + side[0] * across + front[0] * ahead, y + height, z + .5 + side[1] * across + front[1] * ahead]
  const trade = recipes.find(recipe => recipe.station === 'market' && recipe.result.id === Block.CanvasOchre)!
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, kiste: true, waage: market, getauscht: market ? trade.result.count : 0 },
    build({ world, simulation }) {
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, y, z] }] = p.accessPoints
      player.teleport({ position: [x + .5, y + 1, z + .5], yaw, pitch: 0 })
      const [tx, , tz] = at(0, 1, market ? 1 : 2)
      const arrived = () => Math.hypot(player.pose.position[0] - tx, player.pose.position[2] - tz) < .28 &&
        Math.abs(player.pose.position[1] - floorY) < .15
      for (let i = 0; i < 260 && !arrived(); i++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      const access = arrived()
      const action = new InteractionSystem(session, { notice: () => {}, changed: () => {}, fireChanged: () => {},
        useStation: cell => { session.station = cell }, useChest: cell => { session.chest = cell } })
      function use(cell: Vec3, across: number, ahead: number, hitHeight: number) {
        const position = nextTo(cell, floorY - cell[1], across, ahead)
        const dx = cell[0] + .5 - position[0], dz = cell[2] + .5 - position[2]
        player.teleport({ position, yaw: Math.atan2(-dx, -dz), pitch: 0 })
        player.teleport({ ...player.pose, pitch: Math.atan2(cell[1] + hitHeight - player.eye[1], Math.hypot(dx, dz)) })
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      use(chest, 1, 0, .35)
      const stocked = Boolean(session.chestView?.slots.filter(Boolean).length)
      if (scale) {
        const from = session.chestView?.slots.findIndex(stack => stack?.id === Item.CopperIngot) ?? -1
        const to = session.inventory.slots.findIndex(stack => !stack)
        if (from >= 0 && to >= 0) session.moveChest(INVENTORY_SIZE + from, to)
        session.closeChest()
        use(scale, 0, 1.25, .24)
        craftRecipe(session.inventory, trade, 1, session.activeStation)
      }
      return { zugang: access, kiste: stocked, waage: session.activeStation === 'market',
        getauscht: session.inventory.count(Block.CanvasOchre),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: market ? at(-12, 12, 12) : at(-6.8, 6.5, 8), target: at(0, 2.5, 0), time: 150, weather: 'clear' },
      { name: 'gasse', eye: at(0, 4.2, 8.8), target: at(0, 2.1, -2), time: 158, weather: 'clear' },
      { name: 'waren', eye: nextTo(scale ?? chest, scale ? 1.1 : 1.95, 1.55, 2.65),
        target: nextTo(scale ?? chest, .22, .3, -.24), time: 162, weather: 'clear' },
    ],
  }
})
