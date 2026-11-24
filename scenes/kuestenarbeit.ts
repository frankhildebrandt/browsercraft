import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const examples = {
  netze: [['mediterran', 0], ['suedsee', 21], ['frostfjord', 15]],
  holz: [['frostfjord', 14], ['suedsee', 6]],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'netze', ['netze', 'holz'])
  const [biome, seed] = examples[kind][parameters.integer('variante', 0, 0, examples[kind].length - 1)]
  const drying = kind === 'netze'
  const island = { seed: `${biome}:Pfahlwerk ${seed}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (drying ? 'stilt-house-5' : 'stilt-house-2'))
  if (!p) throw new Error('Dieser Arbeitsplatz fehlt auf der Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const w = (Number(p.configuration.get('Breite')) - 1) / 2
  const l = (Number(p.configuration.get('Länge')) - 1) / 2
  const berth = p.configuration.get('Anleger')
  const x = berth === 'Linker Ausleger' ? -w : berth === 'Rechter Ausleger' ? w - 1 : 0
  const end = l + Number(p.configuration.get('Steglänge'))
  const side = p.configuration.get('Holzseite') === 'Rechts' ? 1 : -1
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { anleger: true, werkbank: true, fundkiste: true, netze: drying },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const { player } = session
      let usedBench = false
      const action = new InteractionSystem(session, { notice: () => {}, useStation: () => { usedBench = true },
        changed: () => {}, fireChanged: () => {}, useChest: cell => { session.chest = cell } })
      const yaw = -p.rotation * Math.PI / 2
      player.teleport({ position: at(x, -1.05, end + 1.7), yaw, pitch: 0 })
      const [ex, ey, ez] = at(x, 1, end - 1)
      const arrived = () => Math.hypot(player.pose.position[0] - ex, player.pose.position[2] - ez) < .24
      let climbed = false
      for (let i = 0; i < 240 && !arrived(); i++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        climbed ||= player.travel.climb > 0
      }
      const dock = climbed && arrived() && Math.abs(player.pose.position[1] - ey) < .05
      function useOnDeck(cell: Vec3, z: number) {
        const position = at(0, 1, z)
        const dx = cell[0] + .5 - position[0], dz = cell[2] + .5 - position[2]
        player.teleport({ position, yaw: Math.atan2(-dx, -dz), pitch: 0 })
        player.teleport({ ...player.pose, pitch: Math.atan2(cell[1] + .48 - player.eye[1], Math.hypot(dx, dz)) })
        action.step({ mine: false, place: true, force: false, interact: true }, .25, cell)
      }
      const bench = p.world(drying ? 2 - w : -side * (w - 1), 1, drying ? 1 - l : 0)
      useOnDeck(bench, drying ? 1 - l : 0)
      const chest = p.chests[0]?.at
      if (chest) useOnDeck(chest, 1 - l)
      const supply = drying ? Block.DryingNet : Block.Driftwood
      const hasNet = [...p.overview()].some(([at, id]) => (id === Block.DryingNet || id === Block.DryingNet + 1) &&
        world.baseAt(...at) === id)
      return { anleger: dock, werkbank: usedBench, fundkiste: Boolean(session.chestView?.slots.some(stack => stack?.id === supply)),
        netze: hasNet, varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: at(-9.5, 11, end + 7), target: at(0, 1.6, .8), time: 152, weather: 'clear' },
      { name: 'anleger', eye: at(x - 3.4, 2.8, end + 3.8), target: at(x, .8, end - 2), time: 171, weather: 'clear' },
      { name: 'pfahlwerk', eye: at(x - 3.4, -2.7, end + 3.8), target: at(x, -.9, end - 1), time: 161, weather: 'clear' },
      { name: 'arbeit', eye: at(drying ? -1.3 : side * 1.6, 3.05, l + 1.6), target: at(0, 1.5, -1.2), time: 178, weather: 'clear' },
    ],
  }
})
