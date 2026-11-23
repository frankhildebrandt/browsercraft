import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { oriented, type Box } from '../../../geometry'

const posts: readonly Box[] = [
  [[0, 0, .387], [.119, 1, .613]], [[.881, 0, .387], [1, 1, .613]],
]
const levels = [[.25, .39], [.69, .83]]
const closedMesh: Box[] = [
  ...posts,
  ...levels.map(([y, top]): Box => [[.119, y, .439], [.881, top, .561]]),
  [[.467, .39, .444], [.533, .69, .556]],
]
const closedColliders: readonly Box[] = [...posts, [[.119, 0, .439], [.881, .88, .561]]]
const openMesh: Box[] = [
  ...posts,
  ...levels.flatMap(([y, top]): Box[] => [
    [[.011, y, .613], [.115, top, .986]], [[.885, y, .613], [.989, top, .986]],
  ]),
]
const openColliders: readonly Box[] = [...posts,
  [[.011, 0, .613], [.115, .88, .986]], [[.885, 0, .613], [.989, .88, .986]],
]
const gates = [0, 1].map(direction => ({
  closedMesh: closedMesh.map(box => oriented(box, direction)),
  closedColliders: closedColliders.map(box => oriented(box, direction)),
  openMesh: openMesh.map(box => oriented(box, direction)),
  openColliders: openColliders.map(box => oriented(box, direction)),
}))

export const gateForm: ArchitectureForm = {
  kind: 'gate', states: 4, output: 1, suffix: 'zauntor',
  boxes: ({ direction, open }, _connections, mesh) => {
    const gate = gates[direction]
    if (open) return mesh ? gate.openMesh : gate.openColliders
    return mesh ? gate.closedMesh : gate.closedColliders
  },
}

export default new ArchitecturalBlock(Block.OakGate, 'Eichenzauntor', '#b98553', gateForm, Block.Boards, {
  wood: true,
})
