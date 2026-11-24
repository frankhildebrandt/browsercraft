import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { observationWindow } from '../../../families/observation-window'

export default new ArchitecturalBlock(Block.CopperBasaltWindow, 'Kupferfarbenes Basaltsichtglas', '#633d38',
  observationWindow, Block.SlagBrick, { tint: 0xf0a26f })
