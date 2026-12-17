import { SculptBatch, type PixelColor } from 'slop3.js/three/sculpt-batch'
import { Color, type MeshStandardMaterial } from 'three'
import { surfaceMaterial } from './surface-material'
import { finishes as recipes, type Finish } from './surface-detail'

export type { SculptTemplate as MeshTemplate } from 'slop3.js/geometry/sculpt'
export type { Finish } from './surface-detail'
export type { PixelColor }

const finishes = Object.keys(recipes) as Finish[]
const materials = new Map<Finish, MeshStandardMaterial>()

function material(finish: Finish) {
  let shared = materials.get(finish)
  if (!shared) materials.set(finish, shared = surfaceMaterial(finish))
  return shared
}

export const shade = (hex: PixelColor, factor: number) => new Color(hex).multiplyScalar(factor)

/** Use the character palette and the shared paint materials for each joint. */
export class PixelMesh extends SculptBatch<Finish, MeshStandardMaterial> {
  constructor() { super(finishes, material, 'matte', 'metal') }
}
