import type { Node } from 'three/webgpu'
import { wgslFn } from 'three/tsl'
import { fireMotionWgsl, fireColorWgsl } from 'slop3.js/webgpu/fire-particles'

export const fireMotion = wgslFn<Node[]>(fireMotionWgsl)
export const fireColor = wgslFn<Node[]>(fireColorWgsl)
