import type { BlockType } from '../../block-type'
import { sortDefinitions } from '../../sort-definitions'

export const basicBlocks = sortDefinitions(Object.values(import.meta.glob<BlockType>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })))
