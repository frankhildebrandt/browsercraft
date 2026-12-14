import type { Node } from 'three/webgpu'
import { wgslFn } from 'three/tsl'
import { terrainVisibilityWgsl as visibility } from 'slop3.js/webgpu/terrain-shadows'
import { MIN_Y } from '../../world/grid'

export const terrainVisibilityWgsl = visibility(MIN_Y)
export const terrainVisibility = wgslFn<Node[]>(terrainVisibilityWgsl)
