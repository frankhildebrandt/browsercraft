import type { Node } from 'three/webgpu'
import { wgslFn } from 'three/tsl'
import { adaptWgsl } from 'slop3.js/webgpu/auto-exposure'
import { temporalWgsl } from 'slop3.js/webgpu/temporal-resolve'

export const temporal = wgslFn<Node[]>(temporalWgsl)
export const adapt = wgslFn<Node[]>(adaptWgsl)
