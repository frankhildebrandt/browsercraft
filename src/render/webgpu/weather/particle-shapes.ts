import type { Node } from 'three/webgpu'
import { wgslFn } from 'three/tsl'
import { weatherParticleWgsl, weatherShapeWgsl } from 'slop3.js/webgpu/weather-particles'
import { FIREFLY_RANGE } from '../../firefly-clusters'
import { PRECIPITATION_GRID } from '../../precipitation'
import { WATER_PLANE } from '../../reflection'

export const particleVertex = wgslFn<Node[]>(weatherParticleWgsl({
  grid: PRECIPITATION_GRID, range: FIREFLY_RANGE, waterline: WATER_PLANE,
}))
export const particleFragment = wgslFn<Node[]>(weatherShapeWgsl)
