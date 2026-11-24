import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  tor: [['steppe', 12], ['wueste', 13], ['mediterran', 30]],
  wanderermal: [['steppe', 9], ['hafermark', 24], ['mediterran', 72]],
} as const

function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .21 &&
    Math.abs(player.pose.position[1] - y) < .13
  for (let t = 0; t < 290 && !arrived(); t++)
    player.step({ forward: .87, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'tor', ['tor', 'wanderermal'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, 2)]
  const reveal = parameters.choice('schloss', 'offen', ['offen', 'geschlossen']) === 'offen'
  const sunGate = kind === 'tor'
  const island = { seed: `${biome}:Wegzeichen ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (sunGate ? 'monument-1' : 'monument-2'))
  if (!p) throw new Error('Das Wegzeichen fehlt auf dieser Insel.')
  const { length: l, width: w, rotation } = p
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const locked = p.configuration.get('Fundzugang') === 'Lichtschloss'
  const rest = !sunGate && p.configuration.get('Rastplatz') !== 'Freier Weg'
  const sideLabel = p.configuration.get(sunGate ? 'Fundseite' : 'Wegseite')
  const side = sideLabel === 'Links' ? -1 : 1
  const marker = side * (w - 1)
  const lockCell = p.world(marker, 3, -2)
  const chest = p.chests[0]?.at
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { zugang: true, durchgang: true, rastplatz: rest, zuvorVerdeckt: locked, schlossLeuchtet: locked && reveal,
      fund: sunGate && (!locked || reveal) },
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
      const access = walkTo(player, at(lane, 1, l)) && walkTo(player, at(0, 1, l))
      const passage = walkTo(player, at(0, 1, -l))
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      function use(cell: Vec3, height: number) {
        const [x, , z] = player.eye
        const dx = cell[0] + .5 - x, dz = cell[2] + .5 - z
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(cell[1] + height - player.eye[1], Math.hypot(dx, dz))
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      let seating = false
      let hidden = false
      if (chest && [at(0, 1, 1.42), at(marker, 1, 1.42), at(marker, 1, -.58)].every(point => walkTo(player, point))) {
        if (locked) {
          use(chest, .21)
          hidden = world.read(...lockCell) === Block.SolarLock && !session.chestView
          if (reveal) use(lockCell, .52)
        }
        if (!locked || reveal) use(chest, .21)
      }
      if (rest) seating = walkTo(player, at(0, 1, 1)) && walkTo(player, at(-marker, 1, 1))
      scene.advance(45)
      return { zugang: access, durchgang: passage, rastplatz: seating, zuvorVerdeckt: hidden,
        schlossLeuchtet: locked && Boolean(blocks[world.read(...lockCell)]?.light?.particles),
        fund: Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Sunprism)),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: at(sunGate ? -8.3 : -6.8, sunGate ? 8.5 : 6.2, l + 6.8), target: at(0, 1.95, 0),
        time: 151, weather: 'clear' },
      sunGate
        ? { name: 'fundnische', eye: at(marker + .33, 2.6, .6), target: at(marker, 2.17, -2.35), time: 186, weather: 'clear' }
        : { name: 'zeichen', eye: at(marker - side * 2.7, 2.81, 3.25), target: at(marker, 1.55, 0), time: 158, weather: 'clear' },
    ],
  }
})
