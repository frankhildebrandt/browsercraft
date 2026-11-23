import type { DoorBlock } from '../../families/door-block'
import { sortDefinitions } from '../../sort-definitions'

export const doorKinds = sortDefinitions(Object.values(import.meta.glob<DoorBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })))
