import type { Node } from 'three/webgpu'
import { wgslFn } from 'three/tsl'
import { airWindowWgsl, waterIndexWgsl, waterTransmissionWgsl } from 'slop3.js/webgpu/refraction-window'
import { waterTravelWgsl, waterBodyWgsl, waterOpacityWgsl } from 'slop3.js/webgpu/water-absorption'
import { waterFresnelWgsl, waterGlintWgsl, glintTintWgsl } from 'slop3.js/webgpu/water-glint'
import { shoreFoamWgsl, fallStreakWgsl } from 'slop3.js/webgpu/shore-foam'
import { skyGradientWgsl } from 'slop3.js/webgpu/solar-disc'

export const waterIndex = wgslFn<Node[]>(waterIndexWgsl)
export const airWindow = wgslFn<Node[]>(airWindowWgsl)
export const skyGradient = wgslFn<Node[]>(skyGradientWgsl)
export const waterTransmission = wgslFn<Node[]>(waterTransmissionWgsl)
export const waterTravel = wgslFn<Node[]>(waterTravelWgsl)
export const waterBody = wgslFn<Node[]>(waterBodyWgsl)
export const waterOpacity = wgslFn<Node[]>(waterOpacityWgsl)
export const waterFresnel = wgslFn<Node[]>(waterFresnelWgsl)
export const glintTint = wgslFn<Node[]>(glintTintWgsl)
export const waterGlint = wgslFn<Node[]>(waterGlintWgsl)
export const shoreFoam = wgslFn<Node[]>(shoreFoamWgsl)
export const fallStreak = wgslFn<Node[]>(fallStreakWgsl)
