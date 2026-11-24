import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { oriented, type Box } from '../../../geometry'

/** Rotate a ladder or climbing plant from its backing wall to a cardinal face. */
export function atWall(box: Box, direction: number): Box {
  const [[x0, y0, z0], [x1, y1, z1]] = box
  return oriented(direction === 1 || direction === 2 ? [[x0, y0, 1 - z1], [x1, y1, 1 - z0]] : box, direction)
}

const rails: readonly Box[] = [
  [[.17, 0, .89], [.26, 1, 1]], [[.74, 0, .89], [.83, 1, 1]],
]
const rungs: Box[] = [.13, .39, .65, .91].map(y => [[.26, y - .038, .88], [.74, y + .038, .979]])
const grip: Box = [[.14, 0, .80], [.86, 1, 1]]
const ladders = Array.from({ length: 4 }, (_, direction) => ({
  grip: [atWall(grip, direction)],
  mesh: [...rails, ...rungs].map(box => atWall(box, direction)),
}))

export const ladderForm = {
  kind: 'ladder', states: 4, output: 3, suffix: 'leiter',
  boxes: ({ direction }, _connections, mesh) => mesh ? ladders[direction].mesh : ladders[direction].grip,
} satisfies ArchitectureForm

export default new ArchitecturalBlock(Block.OakLadder, 'Eichenleiter', '#b98553', ladderForm, Block.Boards, {
  wood: true,
})
