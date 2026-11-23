import type { BoxParts } from '../block-geometry'
import type { LightEmission } from '../light'
import { DecorativeBlock } from './decorative-block'
import type { DecorationPattern } from './decorative-block'

interface FloraOptions {
  pattern: DecorationPattern
  shape: BoxParts
  aquatic?: boolean
  light?: LightEmission
}

export class FloraBlock extends DecorativeBlock {
  constructor(id: number, name: string, color: string, options: FloraOptions) {
    if (!options.shape) throw new TypeError(`Pflanze „${name}“ (${id}) benötigt mindestens einen Quader (shape).`)
    super(id, name, color, {
      ...options, category: options.aquatic ? 'shore' : 'garden', solid: false, harvestByHand: true,
      rootsOnPlanter: !options.aquatic,
    })
  }
}
