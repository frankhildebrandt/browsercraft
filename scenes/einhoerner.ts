import { unicornPose } from '../src/game/unicorn-motion'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { raycast } from '../src/world/raycast'
import { UnicornHabitats } from '../src/world/unicorn-habitats'
import { defineScene, type SceneView } from '../tools/scenes/scene'

const sites = {
  alpine:    { biome: 'alpen',      at: [-35.5, 81, -20.5], eye: [-38.3, 82.45, -16.3],  time: 160, clock: 0 },
  steppe:    { biome: 'steppe',     at: [2.5, 37, -4.5],    eye: [-.6, 38.35, -2.83], time: 158, clock: 40.75 },
  grassland: { biome: 'temperate',  at: [28.5, 35, 20.5],   eye: [25.4, 36.35, 23.86], time: 146, clock: 18 },
  woodland:  { biome: 'birkenhain', at: [-12.5, 55, 24.5],  eye: [-9.4, 56.35, 23.14], time: 86, clock: 2.25 },
  summit:    { biome: 'tafelkrone', at: [26.5, 122, -26.5], eye: [27.42, 123.53, -29.4], time: 138, clock: 30 },
  snow:      { biome: 'winterlande', at: [-36.5, 33, -41.5], eye: [-34.7, 34.36, -38.46], time: 84, clock: 3 },
} as const

export default defineScene(parameters => {
  const art = parameters.choice('art', 'alpine', ['alpine', 'steppe', 'grassland', 'woodland', 'summit', 'snow'] as const)
  const { biome, at: [x, y, z], eye, time, clock } = sites[art]
  const cx = chunkOf(x), cz = chunkOf(z)
  const radius = art === 'alpine' ? 5 : art === 'summit' || art === 'snow' ? 3 : 1
  const view: SceneView = { name: art, eye: [...eye], target: [x, y + 1.23, z], time, weatherTime: clock, weather: 'clear' }
  return {
    island: { seed: biome + ':Einhornweide~wild', biome, shape: 'oval', width: 256 },
    chunks: { x: [cx - radius, cx + radius], z: [cz - radius, cz + radius] },
    lod: art === 'alpine' ? 'high' : 'standard', detailDistance: art === 'alpine' ? 7 : 4,
    views: [view], expected: { art, freieSicht: true },
    build({ world }) {
      const pasture = new UnicornHabitats(world).nearby(x, z, 3).find(p => p.variant === art)
      if (!pasture) throw new Error(`Keine Einhornweide bei ${x}, ${z} im Biom ${biome}.`)
      const { position: [px, py, pz], yaw, graze } = unicornPose(pasture, clock)
      view.target = [px - .16 * Math.sin(yaw), py + 1.23 - .28 * graze, pz - .16 * Math.cos(yaw)]
      const direction: Vec3 = [view.target[0] - eye[0], view.target[1] - eye[1], view.target[2] - eye[2]]
      return {
        art: pasture.variant, weideVon: pasture.from.join(', '), weideBis: pasture.to.join(', '),
        freieSicht: !raycast(view.eye, direction, world.read, Math.hypot(...direction)),
      }
    },
  }
})
