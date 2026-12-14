import { uniformLayout } from 'slop3.js/webgpu/uniform-block'

const fields = [
  'eye', 'sun', 'sunColor', 'shade', 'lamps', 'torch', 'fieldOrigin', 'fieldSize',
  'horizon', 'sky', 'mist', 'haze', 'fog', 'weather', 'underwater', 'waterHaze',
  'ground', 'island', 'effects', 'coating', 'fireflies', 'mistArea', 'mistColor',
  'mistSteps', 'volumeSun', 'volumeColor', 'rays', 'rayArea',
] as const

export type FrameVector = typeof fields[number]
export const frameLayout = uniformLayout('Frame', { matrices: ['projection', 'view', 'shadow'], vectors: fields })

/** Keep full-precision camera inputs for culling and write a float32 snapshot for the shader. */
export class TerrainFrame {
  material: 'classic' | 'mapped' | 'detailed' = 'classic'
  readonly block = frameLayout.create()
  projection: ArrayLike<number> = new Float32Array(16)
  view: ArrayLike<number> = new Float32Array(16)

  camera(projection: ArrayLike<number>, view: ArrayLike<number>) {
    this.projection = projection
    this.view = view
    this.block.matrix('projection', projection)
    this.block.matrix('view', view)
  }
}
