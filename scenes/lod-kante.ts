import { defineScene } from '../tools/scenes/scene'

/** Look down from a Mondseen ridge across the detailed forest into the overview. */
export default defineScene(parameters => ({
  island: { seed: '4e03c3c1a8b5674c', width: 2048, shape: 'elbow', biome: 'mondseen' },
  lod: parameters.choice('lod', 'standard', ['low', 'standard', 'high', 'ultra', 'cinematic'] as const),
  chunks: { x: [-10, 1], z: [25, 32] },
  views: [
    { name: 'waldrand', eye: [-74.9, 103, 466.9], target: [-55, 67, 359], time: 118 },
    { name: 'schraeg', eye: [-58, 118, 455], target: [34, 66, 358], time: 84 },
  ],
}))
