import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const view = parameters.choice('ansicht', 'fjord', ['fjord', 'windwehr', 'werft', 'kettenkai'] as const)
  const island = { seed: 'windklamm:Kaltwasser~reich', width: 1024, shape: 'oval', biome: 'windklamm' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const fjord = terrain.fjord!
  const mid = (fjord.reach + fjord.head) / 2
  const panoramic = view === 'fjord'
  const submerged = view === 'kettenkai'
  const yard = view === 'werft'
  const family = { fjord: 'fjord-hall', windwehr: 'fjord-hall', werft: 'fjord-yard', kettenkai: 'fjord-reef' }[view]
  const landmark = terrain.prefabs.find(p => p.design.family === family)!
  const [x, z] = panoramic ? fjord.point(mid) : [landmark.x, landmark.z]
  const [localEyeX, , localEyeZ] = submerged ? landmark.world(-7, 0, 11)
    : yard ? landmark.world(-10, 0, landmark.length + 17) : landmark.world(-19, 0, 28)
  const [eyeX, eyeZ] = panoramic ? fjord.point(fjord.reach + 40, 37) : [localEyeX, localEyeZ]
  const eye: Vec3 = [eyeX + .5, panoramic ? 156 : submerged ? WATERLINE - 3 :
    Math.max(terrain.surface(eyeX, eyeZ) + 9, landmark.y + (yard ? 19 : 10)), eyeZ + .5]
  const look: Vec3 = [x + .5, panoramic ? 62 : landmark.y + (view === 'windwehr' ? 9 : 3), z + .5]
  const radius = panoramic ? 11 : 5
  const cx = chunkOf(x), cz = chunkOf(z)
  const views: SceneView[] = [{ name: view, eye, target: look, time: panoramic ? 51 : 115, weather: 'clear',
    meshStage: panoramic ? 'surface' : 'complete' }]
  if (yard) {
    const center = ([wx, wy, wz]: Vec3): Vec3 => [wx + .5, wy, wz + .5]
    const hull = landmark.configuration.get('Hellingen') === 2 ? 3 : landmark.configuration.get('Taulager') === 'Linkes Fach' ? 3 : -3
    views.push({ ...views[0], name: 'helling', eye: center(landmark.world(0, 4.4, landmark.length + 2)),
      target: center(landmark.world(hull, 1.9, 0)) })
  }
  return {
    island, lod: panoramic ? 'high' : 'standard', detailDistance: panoramic ? 14 : 7,
    chunks: { x: [cx - radius, cx + radius], z: [cz - radius, cz + radius] },
    expected: { seekanal: true, alleFundorte: true, fundVoxel: true, getaucht: submerged, ...(yard && { vorratskiste: true }) },
    build({ world }) {
      const channel = Array.from({ length: 81 }, (_, index) => {
        const u = fjord.head + (fjord.reach + 30 - fjord.head) * index / 80
        const [x, z] = fjord.point(u)
        return terrain.surface(Math.round(x), Math.round(z))
      })
      const fundVoxel = [...landmark.overview()].some(([at, id]) => id === Block.FjordStonework && world.baseAt(...at) === id)
      return { seekanal: Math.max(...channel) < WATERLINE - 8, fundVoxel, getaucht: world.submerged(...eye),
        alleFundorte: terrain.prefabs.filter(p => p.design.id.startsWith('fjord-')).length === 4,
        fundort: landmark.design.name, meter: Math.round(fjord.reach - fjord.head), form: fjord.name,
        ...(yard && { vorratskiste: landmark.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)) }) }
    },
    views,
  }
})
