import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { architectureDirections, oriented, type Box } from '../../../geometry'

const post: Box = [[.36, 0, .36], [.64, 1, .64]]
function rail(direction: number, bottom: number, top: number): Box {
  const box: Box = direction === 0 || direction === 3
    ? [[.427, bottom, .64], [.573, top, 1]] : [[.427, bottom, 0], [.573, top, .36]]
  return oriented(box, direction)
}

const fenceParts = Array.from({ length: 16 }, (_, mask) => ({
  mesh: [post, ...architectureDirections.flatMap((_, i) => mask & (1 << i) ? [rail(i, .25, .39), rail(i, .69, .83)] : [])],
  collision: [post, ...architectureDirections.flatMap((_, i) => mask & (1 << i) ? [rail(i, 0, .88)] : [])],
}))

export const fenceForm: ArchitectureForm = {
  kind: 'fence', states: 1, output: 3, suffix: 'zaun',
  boxes: (_, connections, mesh) => mesh ? fenceParts[connections].mesh : fenceParts[connections].collision,
}

export default new ArchitecturalBlock(Block.OakFence, 'Eichenzaun', '#b98553', fenceForm, Block.Boards, {
  wood: true,
})
