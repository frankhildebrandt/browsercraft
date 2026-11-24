import { Block } from '../../world/block-ids'
import type { BlockType } from '../block-type'
import { oriented, type Box } from '../geometry'
import { DecorativeBlock } from './decorative-block'

export type CanvasColor = 'linen' | 'ochre'
export const stationCanvas = {
  linen: { awning: Block.LinenAwning, curtain: Block.LinenCurtain, material: Block.CanvasLinen, color: '#eee1c7' },
  ochre: { awning: Block.OchreAwning, curtain: Block.OchreCurtain, material: Block.CanvasOchre, color: '#c39453' },
} as const
const curtain: Box = [[0, 0, .43], [1, 1, .57]]

/** A solid, thin fabric screen that can be aligned across either horizontal axis. */
class CanvasCurtain extends DecorativeBlock {
  constructor(color: CanvasColor) {
    const material = stationCanvas[color]
    super(material.curtain, color === 'linen' ? 'Weißer Leinwandvorhang' : 'Ockerfarbener Leinwandvorhang', material.color, {
      category: 'rural', pattern: 'canvas', shape: [curtain], fuel: true, output: 2, ingredients: [[material.material, 2]],
    })
  }

  override get stateCount() { return 2 }
  override placementState(facing: number) { return this.id + facing % 2 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    return this.secondaryState(offset, {}, { render: 'furniture', box: oriented(curtain, offset) })
  }
}

export const canvasCurtain = (color: CanvasColor) => new CanvasCurtain(color)

/** Cast a continuous column shadow while occupying only the upper part of the voxel. */
export function canvasAwning(color: CanvasColor) {
  const material = stationCanvas[color]
  return new DecorativeBlock(material.awning, color === 'linen' ? 'Weißes Sonnensegel' : 'Ockerfarbenes Sonnensegel', material.color, {
    category: 'rural', pattern: 'canvas', shape: [[[0, .88, 0], [1, 1, 1]]], fuel: true, occludes: true,
    output: 2, ingredients: [[material.material, 2]],
  })
}
