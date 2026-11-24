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
  turm: [['perlenlagune', 60], ['suedsee', 128], ['suedsee', 65]],
  warte: [['klippen', 100], ['suedsee', 123], ['perlenlagune', 42]],
} as const

/** Walk a straight segment and account for the height of its landing. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .17 &&
    Math.abs(player.pose.position[1] - y) < .13
  for (let t = 0; t < 260 && !arrived(); t++)
    player.step({ forward: .75, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  player.stopHorizontal()
  return arrived()
}

function aim(player: PlayerController, cell: Vec3, height: number) {
  const [x, , z] = player.eye
  const dx = cell[0] + .5 - x, dz = cell[2] + .5 - z
  player.pose.yaw = Math.atan2(-dx, -dz)
  player.pose.pitch = Math.atan2(cell[1] + height - player.eye[1], Math.hypot(dx, dz))
}

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'turm', ['turm', 'warte'])
  const variant = parameters.integer('variante', 0, 0, 2)
  const [biome, seed] = examples[kind][variant]
  const lit = parameters.choice('signal', 'an', ['an', 'aus']) === 'an'
  const tower = kind === 'turm'
  const island = { seed: `${biome}:Feuerturm und Lotsenwarte ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (tower ? 'shore-tower-7' : 'shore-tower-5'))
  if (!p) throw new Error('Die Küstenwarte fehlt auf dieser Insel.')
  const w = tower ? Number(p.configuration.get('Schaftbreite')) : 3
  const floors = tower ? Number(p.configuration.get('Geschosse')) : 1
  const storey = tower ? 4 : Number(p.configuration.get('Deckhöhe'))
  const top = floors * storey
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const lens = p.world(-2, top + 2, 0)
  const chest = p.chests[0].at
  const camera = at(!tower && variant === 2 ? 11 : -11, top + 3.5, 17)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 6)
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  return {
    island, detailDistance: 7, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { zugang: true, vorrat: true, geschosse: floors, deck: true, signalAn: !tower || lit,
      schaltbar: tower, partikel: tower && lit },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [sx, sy, sz] }] = p.accessPoints
      const start: Vec3 = [sx + .5, sy + 1, sz + .5]
      if (!bodyClear(start, world.read)) start[1]++
      player.teleport({ position: start, yaw: Math.PI - p.rotation * Math.PI / 2, pitch: 0 })
      const access = walkTo(player, at(0, 1, -3))
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      const use = { mine: false, place: true, force: false, interact: true }
      const stock = [at(-1, 1, -3), at(-1, 1, 1)].every(point => walkTo(player, point))
      if (stock) {
        aim(player, chest, .36)
        action.step(use, .25, chest)
      }
      const stocked = Boolean(session.chestView?.slots.filter(Boolean).length)
      session.closeChest()
      walkTo(player, at(-1, 1, -3))
      let climbed = 0
      for (let floor = 0; floor < floors; floor++) {
        const x = w - (floor % 2 ? 3 : 2)
        if (!walkTo(player, at(x, floor * storey + 1, -3)) || !walkTo(player, at(x, (floor + 1) * storey + 1, storey - 2))) break
        climbed++
        if (floor < floors - 1 && ![at(-1, (floor + 1) * storey + 1, storey - 2), at(-1, (floor + 1) * storey + 1, -3)]
          .every(point => walkTo(player, point))) break
      }
      const onDeck = climbed === floors && walkTo(player, at(-2, top + 1, 2))
      let switched = false
      if (tower && onDeck) {
        aim(player, lens, .55)
        const original = world.read(...lens)
        action.step(use, .25, lens)
        switched = world.read(...lens) !== original
        if ((world.read(...lens) === Block.LitCoastLens) !== lit) action.step(use, .25, lens)
      }
      scene.advance(60)
      const light = blocks[world.read(...lens)]?.light
      return { zugang: access, vorrat: stocked, geschosse: climbed, deck: onDeck, signalAn: Boolean(light),
        schaltbar: switched, partikel: Boolean(light?.particles),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: camera, target: at(0, top * .62, 0), time: 151, weather: 'clear' },
      { name: 'seeseite', eye: at(-9.5, top + 2.6, 14), target: at(-.7, top + .9, -.45), time: 239, weather: 'clear' },
      { name: 'signal', eye: at(.25, top + 2.65, 2.9), target: at(-2, top + 2.35, 0), time: 239, weather: 'clear' },
      { name: 'eingang', eye: at(3, 4, -8), target: at(-.4, 1.7, -3.4), time: 163, weather: 'clear' },
    ],
  }
})
