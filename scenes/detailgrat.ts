import { MAX_VIEW_DISTANCE, MIN_VIEW_DISTANCE } from '../src/world/grid'
import { defineScene } from '../tools/scenes/scene'

/** Reuse the reported Alpine seed and camera to inspect the join at maximum detail range. */
export default defineScene(parameters => ({
  island: { seed: '0a73874df44055e0', width: 2048, shape: 'archipelago', biome: 'alpen' },
  lod: 'standard',
  detailDistance: parameters.integer('sichtweite', MAX_VIEW_DISTANCE, MIN_VIEW_DISTANCE, MAX_VIEW_DISTANCE),
  chunks: { x: [23, 34], z: [-36, -24] },
  views: [
    { name: 'bergflanke', eye: [448, 744, -447.5], target: [520, 540, -511], time: 110, meshStage: 'surface' },
    { name: 'aufstieg', eye: [448, 776, -447.5], target: [520, 572, -511], time: 110, meshStage: 'surface' },
    { name: 'polarlicht', eye: [448, 744, -447.5], target: [520, 540, -511], time: 356, sky: 'aurora', meshStage: 'surface' },
  ],
}))
