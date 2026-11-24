import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear, type PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = [2, 1, 5] as const

/** Follow the stairs to their landing without jumping or building. */
function walkTo(player: PlayerController, [x, y, z]: Vec3) {
  const [sx, , sz] = player.pose.position
  player.pose.yaw = Math.atan2(sx - x, sz - z)
  const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .21 &&
    Math.abs(player.pose.position[1] - y) < .15
  for (let t = 0; t < 550 && !arrived(); t++) {
    player.step({ forward: .83, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  player.stopHorizontal()
  return arrived()
}

export default defineScene(parameters => {
  const seed = examples[parameters.integer('variante', 0, 0, 2)]
  const lit = parameters.choice('laterne', 'an', ['an', 'aus']) === 'an'
  const island = { seed: `nebelkrone:Glockenmoor ${seed}~reich`, biome: 'nebelkrone', width: 512, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'nebelkrone-crypt')
  if (!p) throw new Error('Die Versunkene Gruft fehlt auf dieser Insel.')
  const depth = Number(p.configuration.get('Treppenabstieg'))
  const roomCount = Number(p.configuration.get('Räume'))
  const far = -p.length + 1, landing = p.length - depth - 3
  const lantern = p.world(-2, -depth, far + 1)
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const sideRooms = [-1, 1].filter(side => p.writtenBlock(p.world(side * 4, -depth, far + 2)) === Block.Air)
  const side = sideRooms[0] ?? 1
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { abstieg: true, grabfund: true, kapellen: roomCount - 2, kapellenfunde: roomCount - 2, schaltbar: true,
      lichtUndPartikel: lit, trocken: true, rueckweg: true },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const [{ at: [x, ground, z] }] = p.accessPoints
      const entrance: Vec3 = [x + .5, ground + 1, z + .5]
      const chamber = at(0, -depth, far + 2)
      player.teleport({ position: [...entrance], yaw: 0, pitch: 0 })
      const descent = bodyClear(entrance, world.read) && walkTo(player, chamber)
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
        fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      function use(cell: Vec3, height: number) {
        const [x, y, z] = player.eye
        const dx = cell[0] + .5 - x, dz = cell[2] + .5 - z
        player.pose.yaw = Math.atan2(-dx, -dz)
        player.pose.pitch = Math.atan2(cell[1] + height - y, Math.hypot(dx, dz))
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      use(p.world(0, -depth, far), .35)
      const graveFind = Boolean(session.chestView?.slots.some(stack => stack?.id === Item.Crystal))
      use(lantern, .52)
      const switched = world.read(...lantern) === Block.LitCryptLantern
      if (!lit && switched) use(lantern, .52)
      let entered = 0, found = 0
      let dry = !world.submerged(...chamber)
      for (const side of sideRooms) {
        const room = at(side * 5, -depth, far + 2)
        if (walkTo(player, room)) {
          entered++
          session.chest = null
          use(p.world(side * (p.width - 1), -depth, far + 2), .35)
          if (session.chestView?.slots.some(stack => stack?.id === (side < 0 ? Item.Glass : Item.SilverIngot))) found++
          dry &&= !world.submerged(...room)
        }
        walkTo(player, chamber)
      }
      const returnTrip = walkTo(player, entrance)
      scene.advance(250)
      return { abstieg: descent, grabfund: graveFind, kapellen: entered, kapellenfunde: found, schaltbar: switched,
        lichtUndPartikel: Boolean(blocks[world.read(...lantern)]?.light?.particles), trocken: dry, rueckweg: returnTrip,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: 'abstieg', eye: at(-9.3, 9, p.length + 10.5), target: at(0, 3.3, p.length + .1), time: 194, weather: 'graveMist' },
      { name: 'galerie', eye: at(.65, -depth + 1.7, landing - 3.45), target: at(0, -depth + 1, far + .3),
        time: 206, weather: 'clear' },
      ...(sideRooms.length ? [{ name: 'kapelle', eye: at(side * 5.25, -depth + 2.12, far + .48),
        target: at(side * (p.width - 1.1), -depth + 1.1, far + 2.7), time: 207, weather: 'clear' as const }] : []),
      { name: 'grablaterne', eye: at(.4, -depth + 1.45, far + 2.42), target: at(-1.55, -depth + .65, far + .8),
        time: 207, weather: 'clear' },
    ],
  }
})
