import { Block, Item } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections, enclosingBox, oriented, type Box } from '../geometry'
import { DecorativeBlock } from './decorative-block'

/** Inlays relative to the pivot: three silver cups in the basin and a cross in the wall reflector. */
export const mirrorInlays: readonly Vec3[] = [
  [-4, -4, 4], [-2, -4, 6], [0, -4, 4],
  [-2, 2, -6], [-3, 2, -6], [-1, 2, -6], [-2, 1, -6], [-2, 3, -6],
]

function reflection(facing: number, lit: boolean): BlockUseLink[] {
  const [dx, dz] = architectureDirections[facing]
  return mirrorInlays.map(([x, y, z]) => ({
    offset: [dz * x + dx * z, y, dz * z - dx * x],
    from: lit ? Block.Rimeglass : Block.SilverRelief, to: lit ? Block.SilverRelief : Block.Rimeglass,
  }))
}

/** Cut the bevelled silver plate in four overlapping courses around its horizontal axle. */
function pivot(facing: number, raised: boolean): BoxParts {
  const [dx, dz] = architectureDirections[facing]
  const lean = (dz + dx) * (raised ? -1 : 1)
  const parts: [Box, ...Box[]] = [
    [[.12, 0, .13], [.88, .14, .87]], [[.40, .14, .42], [.60, .45, .58]],
    oriented([[.04, .40, .41], [.96, .54, .59]], facing),
  ]
  for (const [i, margin] of [.23, .09, .09, .23].entries()) {
    const z = .5 + lean * (i - 1.5) * .115, y = .23 + i * .17
    parts.push(oriented([[margin, y, z - .095], [1 - margin, y + .17, z + .095]], facing))
  }
  return parts
}

export class CisternMirror extends DecorativeBlock {
  constructor() {
    super(Block.CisternMirror, 'Kippspiegel der Brunnenstube', '#9ebcbe', {
      category: 'metal', pattern: 'polished', build: false, drop: Item.SilverIngot, shape: pivot(0, false),
      useReplacement: Block.CisternMirror + 4, useLinks: reflection(0, false),
      useBlockedNotice: 'Eine Silberfassung im Messbecken oder im Wandspiegel fehlt.',
    })
  }

  override get stateCount() { return 8 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const facing = offset % 4, lit = offset >= 4
    const parts = pivot(facing, lit)
    return this.secondaryState(offset, {
      useReplacement: this.id + (offset + 4) % 8, useLinks: reflection(facing, lit),
      light: lit ? { kind: 'glow', color: 0x86e5e8, reach: 11, power: 11, height: .65,
        distant: { color: [.52, .87, .92], core: [1.1, 2.2, 2.3] } } : undefined,
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
