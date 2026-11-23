import type { SaplingBlock } from '../../families/sapling-block'
import { sortDefinitions } from '../../sort-definitions'

export const treeBlocks = sortDefinitions(Object.values(import.meta.glob<SaplingBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })))
