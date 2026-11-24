import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { isLava } from '../src/world/lava-level'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('ablass', 'offen', ['offen', 'geschlossen']) === 'offen'
  const seed = parameters.integer('seed', 0, 0, 24)
  const island = { seed: `basaltwueste:Glaswerk ${seed}~reich`, biome: 'basaltwueste', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'regional-basaltwueste-kiln')
  if (!p) throw new Error('Das Basaltglaswerk fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const gate = 4 - p.length
  const camera = at(-17, 16, 27)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { ablassOffen: open, lavaImKanal: open, fundkisten: 2, weganschluss: true },
    build(scene) {
      const { world } = scene
      const handle = p.world(0, 1, gate)
      scene.advance(720)
      if (open) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, scene.simulation)
        session.player.teleport({ position: at(2, 1, gate), yaw: (1 - p.rotation) * Math.PI / 2, pitch: -.49 })
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        use.step({ mine: false, place: true, force: false }, SIMULATION_STEP, handle)
      }
      scene.advance(320)
      const channel = Array.from({ length: -gate }, (_, offset) => p.world(0, -1, gate + offset + 1))
      const catchBasin = [-1, 0, 1].flatMap(x => [1, 2, 3, 4].map(z => p.world(x, -2, z)))
      const filled = [...channel, ...catchBasin].filter(cell => isLava(world.read(...cell)))
      return {
        ablassOffen: world.baseAt(...handle) === Block.LitGlassworksFlue,
        lavaImKanal: filled.length > 0, lavazellen: filled.length,
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        weganschluss: p.accessPoints.length > 0,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'glaswerk', eye: camera, target: at(0, 6, 0), time: 144, weather: 'clear' },
      { name: 'schmelzhalle', eye: at(2.7, 3.1, p.length - 1.3), target: at(0, 1.5, gate + 1), time: 215, weather: 'clear' },
      { name: 'glutablass', eye: at(-2.5, 2.7, gate + 2.1), target: at(0, .65, gate + .65), time: 207, weather: 'clear' },
    ],
  }
})
