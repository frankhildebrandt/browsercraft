import type { Node } from 'three/webgpu'
import { wgsl, wgslFn } from 'three/tsl'
import { coastDepthWgsl } from 'slop3.js/webgpu/coast-depth'
import { oceanGridWgsl } from 'slop3.js/webgpu/ocean-grid'
import { oceanWaves, whitecapsWgsl } from 'slop3.js/webgpu/ocean-waves'
import { OVERVIEW_WATER_DEPTH } from '../../world/terrain-overview'
import { SEA_GRID_RADIUS, seaFade, seaWaves } from '../sea-state'

const waves = oceanWaves(seaWaves)
const phases = wgsl(waves.phases)

const coast = wgsl(coastDepthWgsl(OVERVIEW_WATER_DEPTH))

/** Keep one-metre cells near the viewer, stretching only the outermost strip to the horizon. */
export const seaPosition = wgslFn<Node[]>(oceanGridWgsl(SEA_GRID_RADIUS, seaFade), [phases, coast])

export const columnDepth = wgslFn<Node[]>(`
  fn waterDepthAt(p: vec2f, depth: f32, origin: vec2f, size: vec2f, scale: vec2f, useCoast: f32,
      chart: texture_2d<f32>, chartSampler: sampler) -> f32 {
    return waterColumn(p, depth, origin, size, scale, useCoast, chart, chartSampler);
  }
`, [coast])

export const seaSlope = wgslFn<Node[]>(waves.slope, [phases, wgsl(waves.ripples)])
export const windCrests = wgslFn<Node[]>(whitecapsWgsl, [phases])
