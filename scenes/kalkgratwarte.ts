import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [2, 3, 0] as const

/** Follow a flight and judge arrival at its flat landing. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .18 &&
    Math.abs(player.pose.position[1] - y) < .14
  for (let t = 0; t < 330 && !arrived(); t++) {
    player.step({ forward: .75, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const seed = examples[parameters.integer('variante', 0, 0, 2)]
  const island = { seed: `grauweite:Windbecken ${seed}~reich`, biome: 'grauweite', width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'grauweite-windwarte')
  if (!p) throw new Error('Die Kalkgratwarte fehlt auf dieser Insel.')
  const { width: w, length: l } = p
  const height = Number(p.configuration.get('Plattformhöhe')), storey = height / 2
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  return {
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { zugang: true, kiste: true, kartenraum: true, deck: true, wetterbericht: true, windpartikel: true },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      const start: Vec3 = [x + .5, ground + 1, z + .5]
      player.teleport({ position: start, yaw: 0, pitch: 0 })
      const access = bodyClear(start, world.read) && walkTo(player, at(0, 1, 1))

      let weather = ''
      const action = new InteractionSystem(session, { notice: value => { weather = value }, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      function use(cell: Vec3, height: number) {
        const [x, y, z] = player.eye
        const dx = cell[0] + .5 - x, dz = cell[2] + .5 - z
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(cell[1] + height - y, Math.hypot(dx, dz))
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      use(p.chests[0].at, .35)
      const stocked = Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Glass))
      const begin = 1 - l, end = begin + storey + 1
      const charts = [at(0, 1, l - 2), at(w - 1, 1, l - 2), at(w - 1, 1, begin), at(w - 2, 1, begin),
        at(w - 2, storey + 1, end)].every(landing => walkTo(player, landing))
      const upper = [at(w - 4, storey + 1, end), at(w - 4, storey + 1, begin), at(w - 3, storey + 1, begin),
        at(w - 3, height + 1, end)].every(landing => walkTo(player, landing))
      const cross = l - 1
      if (upper && [at(w - 3, height + 1, cross), at(2 - w, height + 1, cross), at(2 - w, height + 1, 1.35)]
        .every(landing => walkTo(player, landing))) {
        use(p.world(2 - w, height + 1, 0), .63)
      }
      scene.advance(100)
      const collector = world.read(...p.world(0, height + 2, l - 2))
      return { zugang: access, kiste: stocked, kartenraum: charts, deck: upper,
        wetterbericht: weather.includes('Wind') && weather.includes('Nächster Wetterabschnitt'),
        windpartikel: Boolean(blocks[collector]?.light?.particles), vorhersage: weather,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'warte', eye: at(13, height + 3.5, l + 16), target: at(0, height * .55, 0),
        time: 155, weather: 'clear' },
      { name: 'messdeck', eye: at(w - .55, height + 6.75, l + 5.5), target: at(1 - w / 2, height + 1.15, 1),
        time: 205, weather: 'clouds', effect: 'sand' },
      { name: 'wetterglas', eye: at(2 - w + .8, height + 2.35, 2.87), target: at(2 - w, height + 1.48, 0),
        time: 201, weather: 'clear' },
      { name: 'kartenraum', eye: at(1.25, storey + 2.66, l - 1.4), target: at(1.3 - w, storey + 1.35, -.55),
        time: 157, weather: 'clear' },
    ],
  }
})
