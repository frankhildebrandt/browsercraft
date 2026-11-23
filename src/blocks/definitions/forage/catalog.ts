import type { ForageBlock } from '../../families/forage-block'
import { sortDefinitions } from '../../sort-definitions'

export const forageBlocks = sortDefinitions(Object.values(import.meta.glob<ForageBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })))
