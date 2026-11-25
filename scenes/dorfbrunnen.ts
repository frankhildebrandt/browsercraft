import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

const examples = [['temperate', 14], ['mediterran', 20], ['mediterran', 63]] as const

/** Walk to a landing or step sideways onto the ladder while holding descend. */
function walkTo(player: PlayerController, [x, y, z]: Vec3, mount = false) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .17 &&
    (mount || Math.abs(player.pose.position[1] - y) < .16)
  for (let t = 0; t < 270 && !arrived(); t++) {
    player.step({ forward: .77, strafe: 0, jump: false, descend: mount, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

/** Move a player along the existing ladder without teleporting between levels. */
function climbTo(player: PlayerController, target: number, up: boolean) {
  const arrived = () => up ? player.pose.position[1] >= target : player.pose.position[1] <= target
  for (let tick = 0; tick < 340 && !arrived(); tick++) {
    player.step({ forward: 0, strafe: 0, jump: up, descend: !up, fast: false }, SIMULATION_STEP)
  }
  return arrived() && Math.abs(player.pose.position[1] - target) < .12
}

export default defineScene(parameters => {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, 2)]
  const island = { seed: `${biome}:Dorfbrunnen ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'well-5')
  if (!p) throw new Error('Der Tiefe Dorfbrunnen fehlt auf dieser Insel.')
  const depth = Number(p.configuration.get('Schachttiefe'))
  const outer = (Number(p.configuration.get('Schachtweite')) + 1) / 2
  const l = p.length + 1, row = 1 - outer, lower = 2 - depth
  const side = p.configuration.get('Wartungsseite') === 'Links' ? -1 : 1
  const open = p.configuration.get('Brunnenhaube') === 'Offenes Schöpfjoch'
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const [{ at: chest }] = p.chests
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, abstieg: true, nischeTrocken: true, wasserAmBoden: true, vorrat: true, rueckweg: true },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      const start: Vec3 = [x + .5, ground + 1, z + .5]
      player.teleport({ position: [...start], yaw: 0, pitch: 0 })
      const outside = side * (outer + 2), stance = row - .18
      const arrival = [at(0, 1, l), at(outside, 1, l), at(outside, 1, stance), at(side, 1, stance)]
      const access = bodyClear(start, world.read) && arrival.every(landing => walkTo(player, landing))
      const descent = access && walkTo(player, at(0, 1, stance), true) && climbTo(player, p.y + lower + .1, false)
      const alcove = at(side * (outer + 1), lower, row)
      const reached = descent && walkTo(player, alcove)
      const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      if (reached) {
        const [x, y, z] = player.eye
        const dx = chest[0] + .5 - x, dz = chest[2] + .5 - z
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(chest[1] + .35 - y, Math.hypot(dx, dz))
        interaction.step({ mine: false, place: true, force: false, interact: true }, .25, chest)
      }
      const stock = Boolean(session.chestView?.slots.some(stack => stack?.id === Block.CeramicJug))
      session.chest = null
      const lowerStep = at(side, lower, stance)
      const back = reached && walkTo(player, lowerStep) && walkTo(player, at(0, lower, stance), true) &&
        climbTo(player, p.y + 1.12, true) && walkTo(player, at(side, 1, stance))
      scene.advance(110)
      return { zugang: access, abstieg: descent, nischeTrocken: reached && !world.submerged(...alcove),
        wasserAmBoden: waterStrength(world.voxelAt(...p.world(0, -depth, 0))) > 0, vorrat: stock, rueckweg: back,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'brunnen', eye: at(side * (open ? 4.8 : 8.8), open ? 5.4 : 7.4, l + (open ? 4.3 : 7)),
        target: at(0, 1.8, .8), time: 148, weather: 'clear' },
      { name: 'schacht', eye: at(-side * .82, 2.32, .87), target: at(0, -depth + .27, 0), time: 148, weather: 'clear' },
      { name: 'nische', eye: at(side * (outer + .21), lower + 1.6, row - .38),
        target: [chest[0] + .5, chest[1] + .56, chest[2] + .5], time: 186, weather: 'clear' },
    ],
  }
})
