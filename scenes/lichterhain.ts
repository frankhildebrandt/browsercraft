import { InteractionSystem } from '../src/game/interaction'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const active = parameters.choice('spur', 'an', ['an', 'aus']) === 'an'
  const seed = parameters.integer('seed', 0, 0, 24)
  const island = { seed: `daemmerhain:Expedition ${seed}~reich`, biome: 'daemmerhain', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-gloam-grove')
  if (!p) throw new Error('Der Lichterhain fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const bank = Number(p.configuration.get('Sporenrichtung')), cache = Number(p.configuration.get('Saatkammerzeile'))
  const camera = at(7, 17, p.length + 3)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 8)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { spurAktiv: active, anzeigeAktiv: active, fundkisten: 2, freieAbzweigung: true },
    build(scene) {
      const { world, simulation } = scene
      const guide = p.world(0, 1, 1), original = world.baseAt(...guide)
      if (active) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        session.player.teleport({ position: at(0, 1, 3), yaw: -p.rotation * Math.PI / 2, pitch: -.45 })
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        use.step({ mine: false, place: true, force: false }, SIMULATION_STEP, guide)
      }
      scene.advance(60)
      return {
        spurAktiv: simulation.fire.sources().some(source => sameCell(source.cell, guide) && source.light.particles?.motion === 'trail'),
        anzeigeAktiv: world.baseAt(...guide) === original + 4,
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        freieAbzweigung: world.baseAt(...p.world(bank * 3, 1, 1)) === Block.Air,
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
        sporenweiser: original >= Block.GroveGuide && original < Block.GroveGuide + 4,
      }
    },
    views: [
      { name: 'lichterhain', eye: camera, target: at(0, 2.8, 0), time: 218, weather: 'clear' },
      { name: 'sporenspur', eye: at(-bank * 1.8, 2.85, 4.45), target: at(bank * 1.8, 1.8, 1), time: 321, weather: 'clear', effect: 'none' },
      { name: 'saatkammer', eye: at(bank * (p.width - 5.1), 2.65, cache + .2),
        target: at(bank * (p.width - 2), 1.65, cache), time: 272, weather: 'clear' },
    ],
  }
})
