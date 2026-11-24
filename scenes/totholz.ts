import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  windwurf: [['nebelwald', 35], ['temperate', 14], ['nebelwald', 10]],
  hohlbuche: [['nebelwald', 3], ['nebelwald', 8], ['nebelwald', 48]],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'windwurf', ['windwurf', 'hohlbuche'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, examples[kind].length - 1)]
  const hollow = kind === 'hohlbuche'
  const island = { seed: `${biome}:Totholz ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (hollow ? 'fallen-log-5' : 'fallen-log-2'))
  if (!p) throw new Error('Dieses Totholz fehlt auf der Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const l = (Number(p.configuration.get('Stammlänge')) - 1) / 2
  const floor = Number(p.configuration.get('Sohlenhöhe') ?? 0)
  const interior = p.configuration.get('Innenraum')
  const stash = interior === 'Wandererversteck'
  const fungus = interior === 'Pilzmulde'
  const growth = p.configuration.get('Bewuchs') === 'Leuchtmoos' ? Block.GlowMoss : Block.ShelfFungus
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { durchgang: hollow, fundkiste: stash, pilzfund: fungus, wurzelmulde: !hollow, bewuchs: !hollow },
    build({ world, simulation }) {
      let passage = false
      let supplies = false
      let harvested = false
      let pit = false
      let grown = false
      if (hollow) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const { player } = session
        const [{ at: [x, y, z] }] = p.accessPoints
        player.teleport({ position: [x + .5, y + 1, z + .5], yaw: -p.rotation * Math.PI / 2, pitch: 0 })
        const [dx, , dz] = at(0, floor + 1, -1)
        const arrived = () => Math.hypot(player.pose.position[0] - dx, player.pose.position[2] - dz) < .28 &&
          Math.abs(player.pose.position[1] - p.y - floor - 1) < .15
        for (let i = 0; i < 260 && !arrived(); i++) {
          player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        }
        passage = arrived()
        const action = new InteractionSystem(session, { notice: () => {}, changed: () => {}, fireChanged: () => {},
          useStation: () => {}, useChest: cell => { session.chest = cell } })
        const from = at(0, floor + 1, -1)
        function aim(cell: Vec3, height: number) {
          const [vx, vz] = [cell[0] + .5 - from[0], cell[2] + .5 - from[2]]
          player.teleport({ position: from, yaw: Math.atan2(-vx, -vz), pitch: 0 })
          player.teleport({ ...player.pose, pitch: Math.atan2(cell[1] + height - player.eye[1], Math.hypot(vx, vz)) })
        }
        if (stash) {
          const chest = p.chests[0].at
          aim(chest, .45)
          action.step({ mine: false, place: true, force: false, interact: true }, .25, chest)
          supplies = Boolean(session.chestView?.slots.some(item => item?.id === Item.Firestarter))
        }
        if (fungus) {
          const cell = p.world(-1, floor + 1, -2)
          aim(cell, .56)
          for (let i = 0; i < 60 && !harvested; i++) {
            action.step({ mine: true, place: false, force: false }, SIMULATION_STEP, cell)
            harvested = session.inventory.count(Block.VeilMushroom) === 1
          }
        }
      } else {
        const [x, , z] = p.world(0, 0, -l - 2)
        const ground = terrain.surface(x, z)
        pit = world.read(x, ground, z) === Block.Air && world.baseAt(x, ground - 2, z) === Block.RootLoam
        grown = [...p.overview()].some(([cell, id]) => id === growth && world.baseAt(...cell) === growth &&
          (growth !== Block.GlowMoss || Boolean(blocks[id].light?.particles)))
      }
      return { durchgang: passage, fundkiste: supplies, pilzfund: harvested, wurzelmulde: pit, bewuchs: grown,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: hollow ? [
      { name: 'hohlbuche', eye: at(-5.2, floor + 4.4, l + 6), target: at(0, floor + 1.65, l - 2), time: 148, weather: 'clear' },
      { name: 'innenraum', eye: at(0, floor + 2.35, 1.9), target: at(0, floor + 1.4, -3), time: 171, weather: 'clear' },
      { name: 'stammseite', eye: at(7, floor + 7.5, l + 4), target: at(0, floor + 1.6, 2), time: 142, weather: 'clear' },
    ] : [
      { name: 'windwurf', eye: at(-7.5, 6, -l - 6), target: at(0, 1.2, -2), time: 158, weather: 'clear' },
      { name: 'wurzelmulde', eye: at(4.5, 4.3, -l - 7), target: at(0, 1.2, -l - 1), time: 171, weather: 'clear' },
      { name: 'stammseite', eye: at(5.5, 4.5, l + 5), target: at(0, 2.1, -2.5), time: growth === Block.GlowMoss ? 242 : 159, weather: 'clear' },
    ],
  }
})
