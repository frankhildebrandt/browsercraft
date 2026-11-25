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

const examples = [['klippen', 18], ['klippen', 14], ['klippen', 7]] as const

/** Follow the supported route without building, jumping or entering through another opening. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .2 &&
    Math.abs(player.pose.position[1] - y) < .15
  for (let t = 0; t < 570 && !arrived(); t++) {
    player.step({ forward: .82, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, 2)]
  const mined = parameters.choice('erz', 'abbauen', ['abbauen', 'intakt']) === 'abbauen'
  const island = { seed: `${biome}:Kristallzeche ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'mine-8')
  if (!p) throw new Error('Die Verlassene Kristallzeche fehlt auf dieser Insel.')
  const { width: w, length: l } = p
  const floor = -Number(p.configuration.get('Abstieg'))
  const first = 4 - l, heading = l - 4 + floor
  const side = p.configuration.get('Lagerseite') === 'Links' ? -1 : 1
  const gated = p.configuration.get('Lagerzugang') === 'Eisengitter'
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const branches = [first, 0].flatMap(z => [-1, 1].filter(sign => p.writtenBlock(p.world(sign * 2, floor + 2, z)) === Block.Air)
    .map(sign => ({ sign, z })))
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, kammern: Number(p.configuration.get('Kammern')), gitterGeoeffnet: gated, vorrat: true,
      erzGefunden: mined, leuchtmoos: true, rueckweg: true },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      const start: Vec3 = [x + .5, ground + 1, z + .5]
      player.teleport({ position: [...start], yaw: 0, pitch: 0 })
      const route = bodyClear(start, world.read) && walkTo(player, at(0, floor + 1, heading - 1))
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      function aim(cell: Vec3, height: number) {
        const [x, y, z] = player.eye
        const dx = cell[0] + .5 - x, dz = cell[2] + .5 - z
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(cell[1] + height - y, Math.hypot(dx, dz))
      }
      function use(cell: Vec3, height: number) {
        aim(cell, height)
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      let reached = 0, opened = false, stocked = false
      for (const { sign, z } of branches) {
        if (!walkTo(player, at(0, floor + 1, z))) continue
        const stock = sign === side && z === first
        if (stock && gated) {
          const gate = p.world(sign * 2, floor + 1, z)
          use(gate, .65)
          opened = architectureStates.get(world.read(...gate))?.open === true
        }
        if (walkTo(player, at(sign * (w - 2), floor + 1, z))) {
          reached++
          if (stock) {
            use(p.chests[0].at, .35)
            stocked = Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Crystal))
            session.chest = null
          }
        }
        walkTo(player, at(0, floor + 1, z))
      }
      const ore = p.world(0, floor + 2, -l)
      if (mined && walkTo(player, at(0, floor + 1, 2 - l))) {
        session.inventory.add(Item.IronPick, 1)
        session.select(session.inventory.slots.findIndex(slot => slot?.id === Item.IronPick))
        aim(ore, .48)
        for (let tick = 0; tick < 170 && world.read(...ore) === Block.Ore; tick++) {
          action.step({ mine: true, place: false, force: false }, SIMULATION_STEP, ore)
        }
      }
      const found = session.inventory.count(Item.Crystal) > 0 && world.read(...ore) === Block.Air
      const back = route && walkTo(player, start)
      scene.advance(100)
      const moss = world.read(...p.world(1, floor + 1, 2 - l))
      return { zugang: route, kammern: reached, gitterGeoeffnet: opened, vorrat: stocked,
        erzGefunden: found, leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'mundloch', eye: at(-10.6, 6.65, l + 11), target: at(0, 1.8, l - 2.3), time: 158, weather: 'clear' },
      { name: 'stollen', eye: at(-.22, floor + 2.2, heading - .1), target: at(0, floor + 1.65, first - 1.8),
        time: 189, weather: 'clear' },
      { name: 'kammer', eye: at(side * 3.05, floor + 2.65, first - .55), target: at(side * (w - 1), floor + 1.4, first),
        time: 189, weather: 'clear' },
      { name: 'ader', eye: at(.18, floor + 2.3, 2.75 - l), target: at(0, floor + 1.72, -l),
        time: 189, weather: 'clear' },
    ],
  }
})
