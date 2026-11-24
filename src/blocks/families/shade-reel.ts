import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections, enclosingBox, oriented } from '../geometry'
import { DecorativeBlock } from './decorative-block'
import { stationCanvas, type CanvasColor } from './station-canvas'

export type ShadeWidth = 3 | 5

export function shadeReelId(width: ShadeWidth, color: CanvasColor, facing: number, open = false) {
  return Block.ShadeReel + Number(width === 5) * 16 + Number(color === 'ochre') * 8 + Number(open) * 4 + facing
}

/** Target identical canopy and curtain positions in both the extended and rolled states. */
export function shadePanels(width: ShadeWidth, color: CanvasColor, facing: number): Array<{ offset: BlockUseLink['offset']; block: number }> {
  const [x, z] = architectureDirections[facing]
  const { awning, curtain } = stationCanvas[color]
  const half = (width - 1) / 2
  const panels: ReturnType<typeof shadePanels> = []
  for (let lane = -half; lane <= half; lane++) for (let run = 1; run <= 3; run++) {
    panels.push({ offset: [x * run - z * lane, 3, z * run + x * lane], block: awning })
  }
  for (let lane = -1; lane <= 1; lane++) for (let rise = 0; rise <= 1; rise++) {
    panels.push({ offset: [x * 3 - z * lane, rise, z * 3 + x * lane], block: curtain + facing % 2 })
  }
  return panels
}

function linkedPanels(width: ShadeWidth, color: CanvasColor, facing: number, open: boolean) {
  return shadePanels(width, color, facing).map(({ offset, block }) =>
    ({ offset, from: open ? Block.Air : block, to: open ? block : Block.Air }))
}

const mechanism: BoxParts = [
  [[.1, 0, .1], [.9, .19, .9]], [[.14, .18, .32], [.28, .87, .68]], [[.72, .18, .32], [.86, .87, .68]],
  [[.19, .48, .23], [.81, .84, .77]], [[.46, .76, .42], [.54, .98, .58]],
]

export class ShadeReel extends DecorativeBlock {
  constructor() {
    super(Block.ShadeReel, 'Sonnensegelwinde', '#b89663', {
      category: 'metal', pattern: 'stormRivets', shape: mechanism, build: false, drop: Item.CopperIngot,
      useReplacement: shadeReelId(3, 'linen', 0, true), useLinks: linkedPanels(3, 'linen', 0, false),
    })
  }

  override get stateCount() { return 32 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const width = offset >= 16 ? 5 : 3
    const color: CanvasColor = offset % 16 >= 8 ? 'ochre' : 'linen'
    const facing = offset % 4, open = offset % 8 >= 4
    const [base, ...sides] = mechanism
    const parts: BoxParts = [oriented(base, facing), ...sides.map(part => oriented(part, facing))]
    return this.secondaryState(offset, {
      useReplacement: shadeReelId(width, color, facing, !open), useLinks: linkedPanels(width, color, facing, open),
      light: open ? { kind: 'glow', color: 0xf6ba75, reach: 5, power: 5, height: .72,
        distant: { color: [1, .73, .46], core: [2.5, 1.86, 1.1] } } : undefined,
    }, { render: 'furniture', box: enclosingBox(parts), parts })
  }
}
