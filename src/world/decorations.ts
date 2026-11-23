import { decorativeBlocks } from '../blocks/definitions/decoration/catalog'

export { decorativeBlocks }
export { decorationCategories } from '../blocks/families/decorative-block'
export type { DecorationCategory, DecorationPattern } from '../blocks/families/decorative-block'

export const decorationById = new Map(decorativeBlocks.map(block => [block.id, block]))
export const decorativeBox = (id: number) => decorationById.get(id)?.box
