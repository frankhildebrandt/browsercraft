import { Block as B, Item } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections, enclosingBox, oriented, type Box } from '../geometry'
import { DecorativeBlock } from './decorative-block'

/** A screw lifts the paddle between two grooved oak uprights. */
function gateShape(facing: number, raised: boolean): BoxParts {
  const h = raised ? .34 : .04
  const boxes: [Box, ...Box[]] = [
    [[.06, 0, .3], [.2, .92, .68]], [[.8, 0, .3], [.94, .92, .68]],
    [[.16, h, .39], [.84, h + .42, .6]], [[.46, h + .4, .45], [.54, .9, .55]],
    [[.04, .85, .42], [.96, .98, .58]],
  ]
  return [oriented(boxes[0], facing), ...boxes.slice(1).map(box => oriented(box, facing))]
}

function connections(stamp: boolean, facing: number, running: boolean): BlockUseLink[] {
  const [dx, dz] = architectureDirections[facing]
  function link([x, y, z]: Vec3, idle: number, active: number): BlockUseLink {
    return { offset: [dz * x + dx * z, y, dz * z - dx * x], from: running ? active : idle, to: running ? idle : active }
  }
  const axle = B.StrauberAxle + (facing + (stamp ? 2 : 0)) % 4, machine = (stamp ? B.BarleyStamp : B.MillRunner) + facing % 2
  return [link([0, -1, 3], axle, axle + 4), link([0, -1, -5], machine, machine + 2),
    link([stamp ? 2 : -2, -2, 3], B.LarchHalf, B.MillJet)]
}

export class MillSluice extends DecorativeBlock {
  constructor(private readonly stamp: boolean) {
    const id = stamp ? B.StampingSluice : B.GrindingSluice
    super(id, stamp ? 'Schütze der Gerstenstampfe' : 'Schütze des Mahlgangs', '#bd8b52', {
      category: 'wood', pattern: 'boards', shape: gateShape(0, false), build: false, drop: Item.IronIngot,
      useReplacement: id + 4, useLinks: connections(stamp, 0, false), useBlockedNotice: 'Gerinne oder Antrieb sind blockiert.',
    })
  }
  override get stateCount() { return 8 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const facing = offset % 4, running = offset >= 4
    const parts = gateShape(facing, running)
    return this.secondaryState(offset, { useReplacement: this.id + (offset + 4) % 8,
      useLinks: connections(this.stamp, facing, running), useTone: running && this.stamp ? 131 : undefined },
    { render: 'furniture', box: enclosingBox(parts), parts })
  }
}
