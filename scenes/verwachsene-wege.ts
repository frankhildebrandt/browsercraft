import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  treppe: [['temperate', 38], ['nebelwald', 49], ['wurzelwildnis', 13]],
  tor: [['temperate', 30], ['regenwald', 22], ['nebelwald', 88]],
} as const

/** Follow a passable segment without relying on jumps or flight. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .21 &&
    Math.abs(player.pose.position[1] - y) < .13
  for (let t = 0; t < 280 && !arrived(); t++)
    player.step({ forward: .8, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'treppe', ['treppe', 'tor'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, 2)]
  const stairs = kind === 'treppe'
  const island = { seed: `${biome}:Verwachsene Wege ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (stairs ? 'woodland-ruin-2' : 'woodland-ruin-8'))
  if (!p) throw new Error('Der verwachsene Weg fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const { length: l, width: w, rotation } = p
  const rise = Number(p.configuration.get('Stufenzahl') ?? 0)
  const route = p.configuration.get('Aufstieg')
  const turnX = route === 'Absatz links' ? -2 : route === 'Absatz rechts' ? 2 : 0
  const middle = Math.ceil(rise / 2)
  const turnZ = 2 - middle
  const top = 1 - rise + Number(!turnX)
  const side = p.configuration.get('Wachseite') === 'Links' ? -1 : 1
  const chest = p.chests[0]?.at
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, durchgang: !stairs, oben: stairs, kletterefeu: stairs, lichtmoos: stairs, wachvorrat: !stairs },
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
      const front = stairs ? 3 : l
      const access = walkTo(player, at(lane, 1, front)) && walkTo(player, at(0, 1, front))
      let passage = false, climbed = false, ivy = false, stocked = false
      if (stairs) {
        const levels = turnX ? [at(0, middle + 1, turnZ), at(turnX, middle + 1, turnZ)] : []
        climbed = [...levels, at(turnX, rise + 1, top)].every(point => walkTo(player, point))
        const wall = at(turnX, 1, top - 3 + .16)
        player.teleport({ position: wall, yaw: Math.PI - angle, pitch: 0 })
        for (let t = 0; t < 220 && player.pose.position[1] < p.y + rise + .98; t++)
          player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        ivy = player.pose.position[1] >= p.y + rise + .98 && walkTo(player, at(turnX, rise + 1, top - 1))
      } else if (chest) {
        passage = walkTo(player, at(0, 1, -l))
        if (walkTo(player, at(0, 1, 0)) && walkTo(player, at(side * (w - 2), 1, 0))) {
          const dx = chest[0] + .5 - player.eye[0], dz = chest[2] + .5 - player.eye[2]
          player.pose.yaw = Math.atan2(-dx, -dz)
          player.pose.pitch = Math.atan2(chest[1] + .36 - player.eye[1], Math.hypot(dx, dz))
          const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
            fireChanged: () => {}, useChest: cell => { session.chest = cell } })
          action.step({ mine: false, place: true, force: false, interact: true }, .25, chest)
          stocked = Boolean(session.chestView?.slots.some(stack => stack?.id === Block.WallIvy))
        }
      }
      scene.advance(28)
      return { zugang: access, durchgang: passage, oben: climbed, kletterefeu: ivy, wachvorrat: stocked,
        lichtmoos: Boolean(stairs && blocks[world.read(...p.world(turnX + 2, rise + 1, top - 1))]?.light),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: stairs ? at(-8, 8.5, 9) : at(-11, 12, l + 10), target: at(0, 2.6, 0), time: 151, weather: 'clear' },
      stairs
        ? { name: 'aufstieg', eye: at(.4, 3.7, 5.8), target: at(turnX * .55, rise * .72, -1), time: 157, weather: 'clear' }
        : { name: 'durchgang', eye: at(.15, 2.8, l + 5), target: at(0, 2.5, -1), time: 161, weather: 'clear' },
      stairs
        ? { name: 'efeu', eye: at(turnX + 1.45, rise - .2, top - 5.45), target: at(turnX, rise - .4, top - 2.4), time: 163, weather: 'clear' }
        : { name: 'wache', eye: at(side * (w - 3.4), 2.48, .3), target: at(side * (w - .7), 1.58, -.25), time: 165, weather: 'clear' },
    ],
  }
})
