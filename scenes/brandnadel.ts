import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [10, 14, 6] as const

/** Walk the route in step with its end heights instead of jumping the ledge. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .19 &&
    Math.abs(player.pose.position[1] - y) < .15
  for (let t = 0; t < 330 && !arrived(); t++) {
    player.step({ forward: .79, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const seed = examples[parameters.integer('variante', 0, 0, 2)]
  const island = { seed: `rotbruch:Schlackentor ${seed}~reich`, biome: 'rotbruch', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'rift-split-needle')
  if (!p) throw new Error('Die Gespaltene Brandnadel fehlt auf dieser Insel.')
  const { width: w, length: l } = p
  const height = Number(p.configuration.get('Kammhöhe')), rise = Number(p.configuration.get('Absatzhöhe'))
  const vents = Number(p.configuration.get('Schwefelaustritte'))
  const side = p.configuration.get('Aussichtsseite') === 'Links' ? -1 : 1
  const form = p.configuration.get('Spaltform')
  const bend = form === 'Versetzte Flanke'
  const ledge = l - rise - 2, lane = side * (w - 1)
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const entrance = ([x, y, z]: Vec3): Vec3 => [x + .5, y + 1, z + .5]
  const start = entrance(p.accessPoints[0].at), exit = entrance(p.accessPoints[1].at)
  const farLane = bend ? side * 2 : 0
  const towerEye = at(-14.2, height * .82, l + 17.5)
  towerEye[1] = Math.max(towerEye[1], terrain.surface(Math.floor(towerEye[0]), Math.floor(towerEye[2])) + 4)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { zugang: true, spaltDurchquert: true, rueckweg: true, aussicht: true, fund: true, schwefelaustritte: vents },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      player.teleport({ position: [...start], yaw: 0, pitch: 0 })
      const near = at(0, 1, l)
      const via = [at(0, 1, 0), at(farLane, 1, -2), at(farLane, 1, -l)]
      const arrived = bodyClear(start, world.read) && walkTo(player, near)
      const passage = arrived && [...via, exit].every(landing => walkTo(player, landing))
      const back = passage && [...via.slice().reverse(), at(0, 1, l - 1)].every(landing => walkTo(player, landing))
      const overlook = back && [at(lane, 1, l - 1), at(lane, rise + 1, ledge), at(lane, rise + 1, ledge - 1)]
        .every(landing => walkTo(player, landing))
      if (overlook) {
        const [chest] = p.chests
        const [x, y, z] = player.eye
        const dx = chest.at[0] + .5 - x, dz = chest.at[2] + .5 - z
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(chest.at[1] + .35 - y, Math.hypot(dx, dz))
        const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
          fireChanged: () => {}, useChest: cell => { session.chest = cell } })
        interaction.step({ mine: false, place: true, force: false, interact: true }, .25, chest.at)
      }
      const emissions = [3, -3].filter(z => {
        const id = world.read(...p.world(-side * 2, 1, z))
        return id === Block.SulfurVent && blocks[id]?.light?.particles
      })
      scene.advance(120)
      return { zugang: arrived, spaltDurchquert: passage, rueckweg: back, aussicht: overlook,
        fund: Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Crystal)), schwefelaustritte: emissions.length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'brandnadel', eye: towerEye, target: at(0, height * .37, 0),
        time: 148, weather: 'clear', sky: 'sulfurSky', effect: 'embers' },
      { name: 'spalte', eye: at(.22, 2.45, l - .27), target: at(farLane * .7, 2.8, -l),
        time: 176, weather: 'clear', sky: 'sulfurSky', effect: 'embers' },
      { name: 'aussicht', eye: at(side * (w + 3.1), rise + 4, ledge + 5.6), target: at(lane, rise + .85, ledge - .4),
        time: 176, weather: 'dust', sky: 'sulfurSky', effect: 'embers' },
      { name: 'schwefel', eye: at(-side * .24, 2.1, 4.78), target: at(-side * 2, 1.4, 3),
        time: 258, weather: 'clear', sky: 'emberNight' },
    ],
  }
})
