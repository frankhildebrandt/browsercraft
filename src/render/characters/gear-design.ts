import type { Vec3 } from '../../world/grid'
import type { ChestDesign } from './folk-plate'

export interface GearDesign extends ChestDesign {
  lining?: Vec3
  wraps?: boolean
}
