import { Block, WOOD_ID_STRIDE } from '../../../world/block-ids'
import { sortDefinitions } from '../../sort-definitions'
import type { WoodenBlock } from '../../families/wooden-block'

const forms: readonly number[] = [Block.Boards, Block.Bench, Block.Chest, Block.Torch, Block.Glow, Block.Campfire]
export const woodenVariants = sortDefinitions(Object.values(import.meta.glob<WoodenBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })), block => {
  const form = forms.indexOf(block.id % WOOD_ID_STRIDE)
  return Math.floor(block.id / WOOD_ID_STRIDE) * (forms.length + 1) + (form === -1 ? forms.length : form)
})
