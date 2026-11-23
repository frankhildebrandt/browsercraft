import type { GeologicalBlock } from '../../families/geological-block'
import { sortDefinitions } from '../../sort-definitions'

export const geologicalBlocks = sortDefinitions(Object.values(import.meta.glob<GeologicalBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })))
