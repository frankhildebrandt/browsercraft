import { Block } from '../../world/block-ids'
import { DecorativeBlock } from './decorative-block'

/** Each orientation has a separate atlas face so the scratched vine follows the working stencil. */
export function plasterField(id: number, name: string) {
  return new DecorativeBlock(id, name, '#9c4c3a', { category: 'ornaments', pattern: 'plasterStar', build: false, drop: Block.Limestone })
}
