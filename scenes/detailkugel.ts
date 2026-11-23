import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

/** Compare the backdrop with and without resident voxel meshes directly below the camera. */
export default defineScene(() => {
  const high: Omit<SceneView, 'name'> = { eye: [-70, 829, 695], target: [-155, 29, 758], time: 110, weatherTime: 8 }
  return {
    island: { seed: '4e03c3c1a8b5674c', width: 2048, shape: 'elbow', biome: 'mondseen' },
    lod: 'standard',
    chunks: { x: [-12, -3], z: [41, 46] },
    views: [
      { ...high, name: 'hoch-nur-fernmesh', meshStage: 'overview' },
      { ...high, name: 'hoch-mit-geladenen-voxeln' },
      { ...high, name: 'rand-der-detailkugel', eye: [-70, 133, 695], target: [-112, 46, 725] },
      { ...high, name: 'nah-mit-voxeln', eye: [-70, 79, 695], target: [-112, 46, 725] },
    ],
  }
})
