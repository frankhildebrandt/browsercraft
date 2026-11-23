import { defineScene } from '../tools/scenes/scene'

/** Reproduce the shoreline in flight and the same chunk boundary just above the sea. */
export default defineScene(parameters => ({
  island: { seed: '4e03c3c1a8b5674c', width: 2048, shape: 'elbow', biome: 'mondseen' },
  lod: parameters.choice('lod', 'low', ['low', 'standard', 'high'] as const),
  chunks: { x: [-14, 0], z: [40, 47] },
  views: [
    { name: 'nachtflug', eye: [-22.6, 115.9, 696.1], target: [-232, 24, 794], time: 356, sky: 'quiet' },
    { name: 'wasserlinie', eye: [-207, 36, 724], target: [-245, 31, 712], time: 112, weather: 'monsoon' },
    { name: 'unter-wasser', eye: [-202, 30.5, 716], target: [-223, 45, 701], time: 112 },
  ],
}))
