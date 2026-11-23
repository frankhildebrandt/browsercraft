import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

/** Capture the same coast before voxel uploads, after the surface, and after the seafloor. */
export default defineScene(() => {
  const camera: Omit<SceneView, 'name' | 'meshStage'> = { eye: [-70, 105, 695], target: [-155, 29, 758], time: 110 }
  return {
    island: { seed: '4e03c3c1a8b5674c', width: 2048, shape: 'elbow', biome: 'mondseen' },
    lod: 'standard',
    chunks: { x: [-14, -2], z: [41, 47] },
    views: [
      { ...camera, name: 'ferne', meshStage: 'overview' },
      { ...camera, name: 'oberflaeche', meshStage: 'surface' },
      { ...camera, name: 'vollstaendig', meshStage: 'complete' },
    ],
  }
})
