import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'bruecke', ['bruecke', 'farnsteg'])
  const biome = parameters.choice('biom', 'nebelwald', ['nebelwald', 'nadelwald'])
  const bridge = kind === 'bruecke'
  const defaults = { nebelwald: [3, 23], nadelwald: [4, 13] }
  const index = parameters.integer('seed', defaults[biome][bridge ? 0 : 1], 0, 64)
  const island = { seed: `${biome}:Walduebergang ${index}~reich`, biome, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === (bridge ? 'bridge-5' : 'bridge-2'))
  if (!p) throw new Error('Dieser Waldübergang fehlt auf der Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const halfLength = (Number(p.configuration.get('Steglänge')) - 1) / 2
  const camera = at(-7.5, 12.5, 9)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 7)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { ueberquert: true, wasser: bridge ? Number(p.configuration.get('Bachbett') === 'Wasserlauf')
      : Number(p.configuration.get('Wasserstellen')) },
    build(scene) {
      scene.advance(40)
      const { world } = scene
      const player = new PlayerController({ position: at(0, 1, halfLength), yaw: -p.rotation * Math.PI / 2, pitch: 0 }, world.read)
      const [x, y, z] = at(0, 1, -halfLength)
      const arrived = () => Math.hypot(player.pose.position[0] - x, player.pose.position[2] - z) < .3
      for (let tick = 0; tick < 240 && !arrived(); tick++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
      }
      const wet = (x: number, z: number) => waterStrength(world.voxelAt(...p.world(x, -1, z))) > 0
      return { ueberquert: arrived() && Math.abs(player.pose.position[1] - y) < .05,
        wasser: bridge ? Number(wet(0, 0)) : Number(wet(-3, -1)) + Number(wet(3, 1)),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · ') }
    },
    views: [
      { name: kind, eye: camera, target: at(0, .8, 0), time: 151, weather: 'clear' },
      { name: bridge ? 'bachbett' : 'bohlen', eye: bridge ? at(-5.6, 3.6, 2.2) : at(-4.65, 3.45, halfLength + 1.8),
        target: at(0, .1, -1), time: 173, weather: 'clear' },
    ],
  }
})
