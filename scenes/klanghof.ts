import { resonanceBowlId, resonancePitches } from '../src/blocks/families/resonance-bowl'
import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

const chords = ['Ohne Grundton', 'Ohne Mittelton', 'Ohne Oberton']

export default defineScene(parameters => {
  const result = parameters.choice('klang', 'richtig', ['richtig', 'falsch', 'stumm'])
  const index = parameters.integer('seed', 3, 0, 32)
  const island = { seed: `mondseen:Klanghof ${index}~reich`, biome: 'mondseen', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'regional-mondseen-waterfront')
  if (!p) throw new Error('Der Klanghof fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const face = 4 - p.length
  const silent = chords.indexOf(String(p.configuration.get('Klangbild')))
  const camera = at(-18, 19, p.length + 13)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 8)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { offen: result === 'richtig', klangschalen: result === 'stumm' ? 0 : result === 'richtig' ? 2 : 3,
      fundkisten: 2, becken: 2 },
    build(scene) {
      const { world, simulation } = scene
      if (result !== 'stumm') {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        const interact = (x: number, z: number) => {
          session.player.teleport({ position: at(x, 1, z + 2), yaw: -p.rotation * Math.PI / 2, pitch: -.43 })
          use.step({ mine: false, place: true, interact: true, force: false }, .25, p.world(x, 1, z))
        }
        for (const pitch of resonancePitches) {
          if (pitch !== silent || result === 'falsch') interact((pitch - 1) * 3, face + 5)
        }
        interact(0, face + 2)
      }
      scene.advance(45)
      return {
        offen: world.baseAt(...p.world(0, 1, face)) === Block.Air,
        klangschalen: resonancePitches.filter(pitch => world.baseAt(...p.world((pitch - 1) * 3, 1, face + 5)) ===
          resonanceBowlId(pitch, true)).length,
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        becken: [-3, 3].filter(x => waterStrength(world.voxelAt(...p.world(x, -1, 4))) > 0).length,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'klanghof', eye: camera, target: at(0, 2, 0), time: 155, weather: 'clear' },
      { name: 'klangraetsel', eye: at(0, 4.8, face + 10.2), target: at(0, 1.3, face + 2), time: 339, weather: 'clear' },
      { name: 'fundkammer', eye: at(1.22, 2.35, face + .12), target: at(-.4, 1.45, face - 2), time: 184, weather: 'clear' },
    ],
  }
})
