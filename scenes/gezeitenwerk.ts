import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  kai: [['mediterran', 96], ['suedsee', 40], ['suedsee', 140]],
  watt: [['mediterran', 12], ['mediterran', 74], ['suedsee', 21]],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'kai', ['kai', 'watt'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, examples[kind].length - 1)]
  const quay = kind === 'kai'
  const island = { seed: `${biome}:Gezeitenwerk ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (quay ? 'breakwater-8' : 'breakwater-1'))
  if (!p) throw new Error('Dieses Gezeitenwerk fehlt auf der Insel.')
  const sea = WATERLINE - p.y
  const water = Number(p.configuration.get('Wasserzugang'))
  const lane = quay ? Number(p.configuration.get('Treppenachse')) : 0
  const [x, y, z] = p.accessPoints[0].at
  const shore = (dx: number, dy: number, dz: number): Vec3 => {
    const [x, y, z] = p.world(dx, sea + dy, water + dz)
    return [x + .5, y, z + .5]
  }
  const steps = quay ? Number(p.configuration.get('Treppenstufen')) : 0
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { uferweg: true, rueckweg: true, gezeiten: true, vorrat: quay },
    build({ world, simulation }) {
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      const yaw = Math.PI - p.rotation * Math.PI / 2
      player.teleport({ position: [x + .5, y + 1, z + .5], yaw, pitch: 0 })
      const [dx, , dz] = shore(lane, 1, quay ? 0 : 1)
      const atEnd = () => Math.hypot(player.pose.position[0] - dx, player.pose.position[2] - dz) < .2 &&
        Math.abs(player.pose.position[1] - WATERLINE - (quay ? 1 : 2)) < .12
      const walk = (arrived: () => boolean) => {
        for (let i = 0; i < 290 && !arrived(); i++) {
          player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        }
        return arrived()
      }
      const approached = walk(atEnd)
      player.teleport({ ...player.pose, yaw: yaw + Math.PI })
      const returned = walk(() => Math.hypot(player.pose.position[0] - x - .5, player.pose.position[2] - z - .5) < .32)
      const chest = p.chests[0]?.at
      if (chest) {
        const [fx, , fz] = p.world(0, 0, 1)
        const [bx, , bz] = p.world(0, 0, 0)
        const reach = 1.2
        const position: Vec3 = [chest[0] + .5 + (fx - bx) * reach, chest[1], chest[2] + .5 + (fz - bz) * reach]
        player.teleport({ position, yaw: yaw + Math.PI, pitch: 0 })
        player.teleport({ ...player.pose, pitch: Math.atan2(chest[1] + .45 - player.eye[1], reach) })
        const action = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {},
          fireChanged: () => {}, useChest: cell => { session.chest = cell } })
        action.step({ mine: false, place: true, force: false, interact: true }, .25, chest)
      }
      return { uferweg: approached, rueckweg: returned,
        gezeiten: [quay ? 1 : 6, 7].every(offset => [lane, lane + 1].some(x => world.submerged(...shore(x, .65, offset)))),
        vorrat: Boolean(session.chestView?.slots.some(stack => stack?.id === Block.RopeCoil)),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: shore(-11, steps + 7.5, 10), target: shore(0, steps * .6 + .5, quay ? -4 : 1), time: 149, weather: 'clear' },
      { name: 'wasserzugang', eye: shore(lane + 3.2, steps + 2.6, 5),
        target: shore(lane, steps * .5 + 1, quay ? -steps / 2 - 1 : 0), time: 162, weather: 'clear' },
    ],
  }
})
