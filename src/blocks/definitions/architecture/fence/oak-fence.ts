import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { architectureDirections, oriented, type Box } from '../../../geometry'

type Rail = readonly [bottom: number, top: number, halfWidth: number]

function rail(direction: number, [bottom, top, halfWidth]: Rail, anchor: number): Box {
  const box: Box = direction === 0 || direction === 3
    ? [[.5 - halfWidth, bottom, 1 - anchor], [.5 + halfWidth, top, 1]]
    : [[.5 - halfWidth, bottom, 0], [.5 + halfWidth, top, anchor]]
  return oriented(box, direction)
}

/** Share connection masks and collision rules across fence profiles. */
export function connectingFence(anchor: number, rails: readonly Rail[], barrier: Rail, postHeight = 1): ArchitectureForm {
  const post: Box = [[anchor, 0, anchor], [1 - anchor, postHeight, 1 - anchor]]
  const fenceParts = Array.from({ length: 16 }, (_, mask) => {
    const links = architectureDirections.flatMap((_, i) => mask & (1 << i) ? [i] : [])
    return {
      mesh: [post, ...links.flatMap(i => rails.map(profile => rail(i, profile, anchor)))],
      collision: [post, ...links.map(i => rail(i, barrier, anchor))],
    }
  })
  return {
    kind: 'fence', states: 1, output: 3, suffix: 'zaun',
    boxes: (_, connections, mesh) => mesh ? fenceParts[connections].mesh : fenceParts[connections].collision,
  }
}

export const fenceForm = connectingFence(.36, [[.25, .39, .073], [.69, .83, .073]], [0, .88, .073])

export default new ArchitecturalBlock(Block.OakFence, 'Eichenzaun', '#b98553', fenceForm, Block.Boards, {
  wood: true,
})
