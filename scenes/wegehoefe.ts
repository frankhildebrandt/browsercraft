import { COAL_HEAT, craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  herberge: [['steppe', 2], ['hafermark', 2], ['mediterran', 44]],
  werkhof: [['mediterran', 35], ['hafermark', 0], ['mediterran', 77]],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'herberge', ['herberge', 'werkhof'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, 2)]
  const inn = kind === 'herberge'
  const island = { seed: `${biome}:Wegehoefe ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (inn ? 'court-5' : 'court-3'))
  if (!p) throw new Error('Der Wegehof fehlt auf dieser Insel.')
  const { y, rotation, length: l } = p
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cells = [...p.overview()]
  const chest = p.chests[0].at
  const hearth = cells.find(([, id]) => id === Block.Campfire)?.[0]
  const bed = cells.find(([, id]) => id === Block.UpholsteredBench)?.[0]
  const guestCrate = bed && cells.find(([[x, y, z], id]) =>
    id === Block.FreightCrate && y === bed[1] && Math.hypot(x - bed[0], z - bed[2]) === 2)?.[0]
  const guestSide = guestCrate && bed ? [(guestCrate[0] - bed[0]) / 2, (guestCrate[2] - bed[2]) / 2] : [1, 0]
  const station = cells.find(([, id]) => id === Block.Furnace || id === Block.Bench)?.[0]
  const trade = p.configuration.get('Gewerk')
  const product = trade === 'Schmiede' ? Item.CopperIngot : trade === 'Zimmerei' ? Block.OakFence : Block.Slabs
  const recipe = recipes.find(recipe => recipe.result.id === product && recipe.station === (trade === 'Schmiede' ? 'furnace' : 'bench'))!
  const side = hearth ? [Math.sign(hearth[0] - chest[0]), Math.sign(hearth[2] - chest[2])] : [Math.cos(rotation * Math.PI / 2), Math.sin(rotation * Math.PI / 2)]
  const front = [-side[1], side[0]]
  const near = ([x, y, z]: Vec3, distance: number, height: number, across = 0): Vec3 =>
    [x + .5 + front[0] * distance + side[0] * across, y + height, z + .5 + front[1] * distance + side[1] * across]
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, vorrat: true, herd: inn, hergestellt: inn ? 0 : recipe.result.count },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      const entrance: Vec3 = [x + .5, ground + 1, z + .5]
      if (!bodyClear(entrance, world.read)) entrance[1]++
      player.teleport({ position: entrance, yaw: -rotation * Math.PI / 2, pitch: 0 })
      const angle = rotation * Math.PI / 2
      const lane = Math.round((x - p.x) * Math.cos(angle) + (z - p.z) * Math.sin(angle))
      const [tx, , tz] = at(lane, 1, l - .7)
      const arrived = () => Math.hypot(player.pose.position[0] - tx, player.pose.position[2] - tz) < .27 &&
        Math.abs(player.pose.position[1] - y - 1) < .15
      for (let t = 0; t < 270 && !arrived(); t++)
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      const access = arrived()
      const action = new InteractionSystem(session, { notice: () => {}, changed: () => {}, fireChanged: () => {},
        useStation: cell => { session.station = cell }, useChest: cell => { session.chest = cell } })
      function use(cell: Vec3, targetY: number) {
        const position = near(cell, 1.18, y + 1 - cell[1])
        player.teleport({ position, yaw: Math.atan2(front[0], front[1]), pitch: 0 })
        player.pose.pitch = Math.atan2(cell[1] + targetY - player.eye[1], 1.18)
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      use(chest, .43)
      const supplies = inn ? [Block.WindgrainLoaf, Item.Firestarter] : recipe.ingredients.map(stack => stack.id)
      if (!inn && recipe.station === 'furnace') supplies.push(Block.Coal)
      const stock = supplies.every(id => {
        const from = session.chestView?.slots.findIndex(stack => stack?.id === id) ?? -1
        const to = session.inventory.slots.findIndex(stack => !stack)
        return from >= 0 && to >= 0 && session.moveChest(INVENTORY_SIZE + from, to)
      })
      session.closeChest()
      if (hearth) {
        session.select(session.inventory.slots.findIndex(stack => stack?.id === Item.Firestarter))
        use(hearth, .13)
      }
      if (station) {
        use(station, .46)
        const heat = session.activeStation === 'furnace' && session.inventory.remove(Block.Coal, 1) ? COAL_HEAT : 0
        craftRecipe(session.inventory, recipe, 1, session.activeStation, heat)
      }
      scene.advance(26)
      return { zugang: access, vorrat: stock, herd: Boolean(hearth && session.fire.has(hearth)),
        hergestellt: inn ? 0 : session.inventory.count(product),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: at(inn ? -13 : -10, inn ? 13 : 10, l + 10), target: at(0, 2.6, -1), time: 150, weather: 'clear' },
      { name: 'hof', eye: at(.1, 4.2, l + 3.5), target: at(0, 2.7, -2), time: 157, weather: 'clear' },
      { name: inn ? 'stube' : 'werkplatz', eye: near(chest, 2.45, 1.82, -.55), target: near(hearth ?? station ?? chest, 0, .49, -.6),
        time: 169, weather: 'clear' },
      ...(bed ? [{ name: 'kammer',
        eye: [bed[0] + .5 + guestSide[0] - 2 * guestSide[1], bed[1] + 1.6, bed[2] + .5 + 2 * guestSide[0] + guestSide[1]] as Vec3,
        target: [bed[0] + .5 + guestSide[0] * .5, bed[1] + .55, bed[2] + .5 + guestSide[1] * .5] as Vec3,
        time: 151, weather: 'clear' as const }] : []),
    ],
  }
})
