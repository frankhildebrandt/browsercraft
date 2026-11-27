import { WOOD_ID_STRIDE } from '../../../world/block-ids'
import { sortDefinitions } from '../../sort-definitions'
import { architectureCategories, type ArchitecturalBlock } from '../../families/architectural-block'

const forms = Object.keys(architectureCategories)
export const architectureBlocks = sortDefinitions(Object.values(import.meta.glob<ArchitecturalBlock>([
  './**/*.ts', '!./**/catalog.ts', '!./**/course-forms.ts',
], { eager: true, import: 'default' })),
  block => Math.floor(block.id / WOOD_ID_STRIDE) * forms.length + forms.indexOf(block.form))
