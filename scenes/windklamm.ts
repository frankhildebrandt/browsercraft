import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const view = parameters.choice('ansicht', 'fjord', ['fjord', 'windwehr', 'werft', 'kettenkai'] as const)
  const island = { seed: 'windklamm:Kaltwasser~reich', width: 1024, shape: 'oval', biome: 'windklamm' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const fjord = terrain.fjord!
  const mid = (fjord.reach + fjord.head) / 2
  const panoramic = view === 'fjord'
  const submerged = view === 'kettenkai'
  const family = { fjord: 'fjord-hall', windwehr: 'fjord-hall', werft: 'fjord-yard', kettenkai: 'fjord-reef' }[view]
  const landmark = terrain.prefabs.find(p => p.design.family === family)!
  const [x, z] = panoramic ? fjord.point(mid) : [landmark.x, landmark.z]
  const [localEyeX, , localEyeZ] = submerged ? landmark.world(-7, 0, 11) : landmark.world(-19, 0, 28)
  const [eyeX, eyeZ] = panoramic ? fjord.point(fjord.reach + 40, 37) : view === 'werft' ?
    viewFromWater(terrain, x, z) : [localEyeX, localEyeZ]
  const eye: Vec3 = [eyeX + .5, panoramic ? 156 : submerged ? WATERLINE - 3 :
    Math.max(terrain.surface(eyeX, eyeZ) + 9, landmark.y + 10), eyeZ + .5]
  const look: Vec3 = [x + .5, panoramic ? 62 : landmark.y + (view === 'windwehr' ? 9 : 3), z + .5]
  const radius = panoramic ? 11 : 5
  const cx = chunkOf(x), cz = chunkOf(z)
  return {
    island, lod: panoramic ? 'high' : 'standard', detailDistance: panoramic ? 14 : 7,
    chunks: { x: [cx - radius, cx + radius], z: [cz - radius, cz + radius] },
    expected: { seekanal: true, alleFundorte: true, fundVoxel: true, getaucht: submerged },
    build({ world }) {
      const channel = Array.from({ length: 81 }, (_, index) => {
        const u = fjord.head + (fjord.reach + 30 - fjord.head) * index / 80
        const [x, z] = fjord.point(u)
        return terrain.surface(Math.round(x), Math.round(z))
      })
      const fundVoxel = [...landmark.overview()].some(([at, id]) => id === Block.FjordStonework && world.baseAt(...at) === id)
      return { seekanal: Math.max(...channel) < WATERLINE - 8, fundVoxel, getaucht: world.submerged(...eye),
        alleFundorte: terrain.prefabs.filter(p => p.design.id.startsWith('fjord-')).length === 4,
        fundort: landmark.design.name, meter: Math.round(fjord.reach - fjord.head), form: fjord.name }
    },
    views: [{ name: view, eye, target: look, time: panoramic ? 51 : 115, weather: 'clear',
      meshStage: panoramic ? 'surface' : 'complete' }],
  }
})

function viewFromWater(terrain: Terrain, x: number, z: number): [number, number] {
  const fjord = terrain.fjord!
  let closest: [number, number] = [x, z + 20], distance = Infinity
  for (let u = fjord.head; u <= fjord.reach; u += 3) {
    const current = fjord.point(u)
    const separation = Math.hypot(current[0] - x, current[1] - z)
    if (separation < distance) { closest = current; distance = separation }
  }
  const factor = Math.min(1, 28 / distance)
  return [x + (closest[0] - x) * factor, z + (closest[1] - z) * factor]
}
