import { decorativeBlocks as decorationStates } from '../blocks/definitions/decoration/catalog'

export const decorativeBlocks = decorationStates.filter(block => block.creative)
export { decorationCategories } from '../blocks/families/decorative-block'
export type { DecorationCategory, DecorationPattern } from '../blocks/families/decorative-block'

export const decorationById = new Map(decorativeBlocks.map(block => [block.id, block]))
