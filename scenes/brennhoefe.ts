import { COAL_HEAT, craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  toepferei: [['mediterran', 13], ['mediterran', 18], ['hafermark', 3]],
  ziegelhof: [['mediterran', 16], ['hafermark', 18], ['hafermark', 4]],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'toepferei', ['toepferei', 'ziegelhof'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, examples[kind].length - 1)]
  const pottery = kind === 'toepferei'
  const island = { seed: `${biome}:Brennhof ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (pottery ? 'kiln-5' : 'kiln-7'))
  if (!p) throw new Error('Dieser Brennhof fehlt auf der Insel.')
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const furnaces = [...p.overview()].filter(([, id]) => id === Block.Furnace).map(([cell]) => cell)
  const bench = [...p.overview()].find(([, id]) => id === Block.Bench)![0]
  const [sx, sy, sz] = p.accessPoints[0].at
  const [fx, , fz] = p.world(0, 0, 1)
  const [frontX, frontZ] = [fx - p.x, fz - p.z]
  const length = pottery ? (Number(p.configuration.get('Hoftiefe')) - 1) / 2 : 6
  const product = pottery ? Block.Terracotta : Block.Brick
  const firing = recipes.find(recipe => recipe.station === 'furnace' && recipe.result.id === product)!
  const facing = -p.rotation * Math.PI / 2
  const fromFront = ([x, y, z]: Vec3, distance: number, height = 0): Vec3 =>
    [x + .5 + frontX * distance, y + height, z + .5 + frontZ * distance]
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, werkbank: true, vorrat: true, ofen: pottery ? 1 : 2, gebrannt: firing.result.count },
    build({ world, simulation }) {
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const action = new InteractionSystem(session, { notice: () => {}, changed: () => {}, fireChanged: () => {},
        useStation: cell => { session.station = cell }, useChest: cell => { session.chest = cell } })
      player.teleport({ position: [sx + .5, sy + 1, sz + .5], yaw: facing, pitch: 0 })
      const [x, , z] = at(0, 1, length - 1)
      const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .26 &&
        Math.abs(player.pose.position[1] - p.y - 1) < .15
      for (let i = 0; i < 270 && !arrived(); i++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      const access = arrived()
      function use(cell: Vec3) {
        const distance = 1.15
        player.teleport({ position: fromFront(cell, distance), yaw: facing, pitch: 0 })
        player.teleport({ ...player.pose, pitch: Math.atan2(cell[1] + .45 - player.eye[1], distance) })
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      use(bench)
      const workshop = session.activeStation === 'bench'
      use(p.chests[0].at)
      const stock = [Block.RedClay, Block.Coal].map(id => {
        const from = session.chestView?.slots.findIndex(stack => stack?.id === id) ?? -1
        const to = session.inventory.slots.findIndex(stack => !stack)
        return from >= 0 && to >= 0 && session.moveChest(INVENTORY_SIZE + from, to)
      }).every(Boolean)
      session.closeChest()
      let used = 0
      for (const cell of furnaces) {
        session.station = null
        use(cell)
        if (session.activeStation === 'furnace') used++
      }
      const heat = session.inventory.remove(Block.Coal, 1) ? COAL_HEAT : 0
      craftRecipe(session.inventory, firing, 1, session.activeStation, heat)
      return { zugang: access, werkbank: workshop, vorrat: stock, ofen: used, gebrannt: session.inventory.count(product),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: at(pottery ? -10 : -12, 12, 11), target: at(0, 2.8, 0), time: 145, weather: 'clear' },
      { name: 'hofseite', eye: at(11, 10.5, 8), target: at(0, 2.8, -1), time: 151, weather: 'clear' },
      { name: 'ofenmauer', eye: at(-1, 4.6, pottery ? 5 : 2.8), target: fromFront(furnaces[0], 0, .8), time: 162, weather: 'clear' },
      { name: 'werkbank', eye: fromFront(bench, 2.25, 1.65), target: fromFront(bench, -.65, .65), time: 174, weather: 'clear' },
    ],
  }
})
