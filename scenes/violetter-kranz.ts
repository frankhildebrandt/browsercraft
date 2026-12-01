import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { leyGateLayout } from '../src/world/prefabs/island/parts/violet-city/ley-gate'
import { districtLots } from '../src/world/prefabs/island/parts/violet-city/district-plan'
import { citadelHalf } from '../src/world/prefabs/island/definitions/field/landmarks/violetter-kranz'
import { defineScene } from '../tools/scenes/scene'

const examples = [
  ['steppe', 2],
  ['steppe', 143],
] as const

/** Walk the ring street into the citadel and stop at the chest. */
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
  const island = { seed: `${biome}:Violetter Kranz ${seed}~reich`, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'violet-ring-city')
  if (!p) throw new Error('Der violette Kranz fehlt auf dieser Insel.')
  const site = p
  if (parameters.choice('bereich', 'stadt', ['stadt', 'unterseite']) === 'unterseite') {
    const x = p.x + 3, z = p.z + 7, y = terrain.surface(x, z)
    const cx = chunkOf(x), cz = chunkOf(z)
    return { island, detailDistance: 4, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
      views: [{ name: 'unterseite', eye: [x + .5, y + 2.6, z + .5], target: [x + 4, y + 13, z - 24],
        time: 170, weather: 'clear', meshStage: 'surface' }] }
  }
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const { shrine, landing, runes } = leyGateLayout(p)
  const depth = Number(p.configuration.get('Nord-Süd-Spanne')) / 2
  const half = Number(p.configuration.get('Grösse')) / 2
  const lot = districtLots(p, half, depth, citadelHalf(half))[0]
  return {
    island, detailDistance: 20,
    chunks: { x: [Math.max(chunkOf(terrain.minX), chunkOf(p.minX) - 3), Math.min(chunkOf(terrain.maxX), chunkOf(p.maxX) + 3)], z: [Math.max(chunkOf(terrain.minZ), chunkOf(p.minZ) - 3), Math.min(chunkOf(terrain.maxZ), chunkOf(p.maxZ) + 3)] },
    expected: {
      gesperrt: true, fehlfolge: true, runen: true, zugang: true, tor: true, torGeoeffnet: sealed, fund: true, leuchtmoos: true, rueckweg: true,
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
      function activate(cell: Vec3) {
        aim(cell, .62)
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      const start: Vec3 = [shrine[0] + .5, shrine[1], shrine[2] + 2.5]
      player.teleport({ position: start, yaw: 0, pitch: 0 })
      activate(shrine)
      const locked = player.pose.position[1] === shrine[1]
      function touchRune(index: number) {
        const rune = runes[index], y = shrine[1], corridor = shrine[2] - .6
        const x = rune[0] + .5, front = rune[2] + 1.9
        // The southern edge is clear of all three plinths.
        if (!walkTo(player, [player.pose.position[0], y, corridor]) ||
            !walkTo(player, [x, y, corridor]) || !walkTo(player, [x, y, front])) return false
        activate(rune)
        return walkTo(player, [x, y, corridor])
      }
      // Start beside the keystone so the first walk goes past the side of it.
      let solved = walkTo(player, [shrine[0] + 2.5, shrine[1], start[2]]) && touchRune(0) && touchRune(2)
      const reset = solved && runes.every(cell => world.read(...cell) === Block.LeyRune)
      for (const i of [0, 1, 2]) solved &&= touchRune(i)
      solved &&= runes.every(cell => world.read(...cell) === Block.LitLeyRune)
      if (solved && walkTo(player, [shrine[0] + 1.5, shrine[1], shrine[2] - .6])) activate(shrine)
      const arrived = Math.abs(player.pose.position[1] - landing[1]) < 1 && bodyClear(player.pose.position, world.read)
      const beforeGate = arrived && walkTo(player, at(0, 1, doorZ + 2))
      const opened = beforeGate && sealed && openGate(0, 1, doorZ)
      const entered = beforeGate && walkTo(player, at(standX, standY, standZ))
      const found = entered && takeChest()
      session.closeChest()
      if (found && walkTo(player, at(0, 1, depth - 25))) activate(landing)
      const back = Math.abs(player.pose.position[1] - shrine[1]) < 1 && bodyClear(player.pose.position, world.read)
      const moss = world.read(...p.world(1, 2, 4))
      return {
        gesperrt: locked, fehlfolge: reset, runen: solved, zugang: arrived, tor: entered, torGeoeffnet: opened, fund: found,
        leuchtmoos: Boolean(blocks[moss]?.light?.particles), rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'kranz', eye: at(half * 1.45, 99, half * 1.65), target: at(0, 12, -3), time: 170, weather: 'clear' },
      { name: 'runenhain', eye: [shrine[0] + 8, shrine[1] + 4, shrine[2] + 9],
        target: [shrine[0], shrine[1] + 1, shrine[2] - 2], time: 169, weather: 'clear' },
      { name: 'markt', eye: at(3, 5, doorZ - 2), target: at(0, 19, 0), time: 166, weather: 'clear' },
      { name: 'haeuser', eye: at(lot.x - 14, 20, lot.z + lot.size + 18),
        target: at(lot.x + 8, 11, lot.z + 5), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(-6, 4, 8),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
