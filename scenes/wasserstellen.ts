import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'brunnen', ['brunnen', 'trog'])
  const biome = parameters.choice('biom', 'steppe', ['steppe', 'temperate'])
  const well = kind === 'brunnen'
  const defaultSeed = biome === 'steppe' ? well ? 16 : 14 : well ? 5 : 46
  const index = parameters.integer('seed', defaultSeed, 0, 64)
  const island = { seed: `${biome}:Wasserstelle ${index}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (well ? 'well-1' : 'well-2'))
  if (!p) throw new Error('Diese Wasserstelle fehlt auf der Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const depth = well ? Number(p.configuration.get('Schachttiefe')) : 0
  const half = (Number(p.configuration.get(well ? 'Schachtweite' : 'Troglänge')) - 1) / 2
  const side = p.configuration.get(well ? 'Schöpfseite' : 'Trogseite') === 'Links' ? -1 : 1
  const source = side * (well ? half + 3 : 3)
  const camera = well ? at(-8, 9.5, 12) : at(-7, 13.5, 9)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 5)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { wasser: true, frei: true, fundkisten: 1 },
    build(scene) {
      const { world } = scene
      scene.advance(35)
      const water = (x: number, y: number, z: number) => waterStrength(world.voxelAt(...p.world(x, y, z))) > 0
      let accessible = world.baseAt(...p.world(0, 1, 2)) === Block.Air
      if (well) {
        const player = new PlayerController({ position: at(source, 1 - depth, -half), yaw: -p.rotation * Math.PI / 2, pitch: 0 }, world.read)
        for (let tick = 0; tick < 180 && player.pose.position[1] < p.y + 1.99; tick++) {
          player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
        }
        accessible = player.pose.position[1] > p.y + 1.97
      }
      return { wasser: well ? water(source, -depth, 0) && !water(source, 0, 0)
        : Array.from({ length: 2 * half + 1 }, (_, i) => i - half).every(z => water(source, 0, z)) && !water(source - side, 0, 0),
      frei: accessible, fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
      varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: camera, target: at(0, 2, 0), time: 151, weather: 'clear' },
      well ? { name: 'schacht', eye: at(source + .15, 1.4 - depth, .27), target: at(source, 2.5, -.5), time: 161, weather: 'clear' }
        : { name: 'traenke', eye: at(source - side * 3, 4.6, half + 1), target: at(source, .4, 0), time: 160, weather: 'clear' },
    ],
  }
})
