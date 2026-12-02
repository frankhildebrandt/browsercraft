import { Block as B } from '../../../../world/block-ids'
import type { BoxParts } from '../../../block-geometry'
import type { BlockType, BlockUseLink } from '../../../block-type'
import { DecorativeBlock } from '../../../families/decorative-block'
import { architectureDirections, enclosingBox } from '../../../geometry'

/** Change the signal and exchange the wagon with bare track at the two buffer stops. */
function shunt(facing: number, siding: boolean): BlockUseLink[] {
  const [dx, dz] = architectureDirections[facing]
  const rail = B.MineTrack + facing % 2
  return [1, 3].map((x, i) => ({
    offset: [dz * x - dx * 3, 0, -dx * x - dz * 3],
    from: Boolean(i) === siding ? B.DepotCart : rail,
    to: Boolean(i) === siding ? rail : B.DepotCart,
  }))
}

function handle(facing: number, siding: boolean): BoxParts {
  const [x, z] = architectureDirections[(facing + (siding ? 1 : 3)) % 4]
  return [
    [[.07, 0, .08], [.93, .12, .92]], [[.34, .12, .34], [.66, .36, .66]],
    [[.43 + x * .10, .33, .43 + z * .10], [.57 + x * .10, .62, .57 + z * .10]],
    [[.41 + x * .20, .58, .41 + z * .20], [.59 + x * .20, .78, .59 + z * .20]],
    [[.34 + x * .28, .75, .34 + z * .28], [.66 + x * .28, .97, .66 + z * .28]],
  ]
}

class DepotPoints extends DecorativeBlock {
  constructor() {
    super(B.DepotPoints, 'Rangierhebel der Kehrbogenbahn', '#e7aa52', {
      category: 'metal', pattern: 'metal', shape: handle(0, false), build: false,
      useLinks: shunt(0, false), useReplacement: B.DepotPoints + 4,
      useBlockedNotice: 'Die Lore oder das freie Ladegleis fehlt.',
    })
  }
  override get stateCount() { return 8 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const facing = offset % 4, siding = offset >= 4
    const parts = handle(facing, siding)
    return this.secondaryState(offset, {
      useLinks: shunt(facing, siding), useReplacement: this.id + facing + (siding ? 0 : 4),
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

export default new DepotPoints()
