import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { transpose, type Box } from '../../../geometry'
import { windowForm } from './oak-window'

/** A thick plate with an eight-sided opening stands in for the riveted ring of a sidelight. */
const plate: Box[] = [
  [[0, 0, .28], [1, .2, .72]], [[0, .8, .28], [1, 1, .72]], [[0, .2, .28], [.2, .8, .72]], [[.8, .2, .28], [1, .8, .72]],
]
for (const x of [.2, .68]) for (const y of [.2, .68]) plate.push([[x, y, .28], [x + .12, y + .12, .72]])
const bounds: Box = [[0, 0, .28], [1, 1, .72]]
const panes = [[bounds], [transpose(bounds)]]

export const portholeForm: ArchitectureForm = {
  ...windowForm, suffix: 'bullauge',
  glass: { ...windowForm.glass, frame: [plate, plate.map(transpose)] },
  boxes: ({ direction }) => panes[direction],
}

export default new ArchitecturalBlock(Block.Porthole, 'Bullauge in schwarzer Rumpfplatte', '#24272c', portholeForm, Block.HullPlate, {
  tint: 0xc2e2ea,
})
