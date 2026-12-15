import type { Submission } from 'slop3.js/three/static-draws'

export const DEFAULT_TERRAIN_BATCHING = 'pull'

export interface WebGpuOptions {
  terrainSubmission?: Submission
  /** Opt in to the experimental terrain pipeline with its own WebGPU shaders and buffers. */
  nativeTerrain?: boolean
  /** Omit for vertex pulling. Use true for the index cache or false for direct draws. */
  batchTerrain?: boolean | 'pull'
}
