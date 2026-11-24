import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('zulauf', 'rechts', ['zu', 'links', 'rechts', 'beide'])
  const index = parameters.integer('seed', 0, 0, 24)
  const island = { seed: `salzpfanne:Salzsieder ${index}~reich`, biome: 'salzpfanne', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'regional-salzpfanne-terrace')
  if (!p) throw new Error('Der Salzsiederhof fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const left = open === 'links' || open === 'beide', right = open === 'rechts' || open === 'beide'
  const gate = 4 - p.length
  const camera = at(-17, 17, p.length + 16)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 8)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { ablassLinks: left, ablassRechts: right, soleLinks: left, soleRechts: right, fundkisten: 2 },
    build(scene) {
      const { world, simulation } = scene
      const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
      const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
      for (const side of [-1, 1]) {
        if (!(side < 0 ? left : right)) continue
        session.player.teleport({ position: at(side * 2, 1, gate), yaw: (-side - p.rotation) * Math.PI / 2, pitch: -.46 })
        use.step({ mine: false, place: true, interact: true, force: false }, .25, p.world(side * 4, 1, gate))
      }
      scene.advance(480)
      const wet = (side: number) => Array.from({ length: 13 }, (_, i) => gate + i + 1).some(z =>
        [-4, -3, -2, -1].some(y => waterStrength(world.voxelAt(...p.world(side * 4, y, z))) > 0))
      return {
        ablassLinks: world.baseAt(...p.world(-4, 1, gate)) === Block.OpenSalternValve,
        ablassRechts: world.baseAt(...p.world(4, 1, gate)) === Block.OpenSalternValve,
        soleLinks: wet(-1), soleRechts: wet(1), fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'salzsiederhof', eye: camera, target: at(0, 1.4, 0), time: 137, weather: 'clear' },
      { name: 'solebecken', eye: at(-.7, 7.8, gate + 7.4), target: at(0, -.9, gate + 3.5), time: 171, weather: 'clear' },
      { name: 'soleverteiler', eye: at(1.6, 2.8, gate + 2.1), target: at(4, 1.5, gate - .2), time: 212, weather: 'clear' },
    ],
  }
})
