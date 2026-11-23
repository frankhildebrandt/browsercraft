import { architectureBlocks } from './definitions/architecture/catalog'
import { basicBlocks } from './definitions/basic/catalog'
import { decorativeBlocks } from './definitions/decoration/catalog'
import { doorKinds } from './definitions/doors/catalog'
import { forageBlocks } from './definitions/forage/catalog'
import { geologicalBlocks } from './definitions/geology/catalog'
import { dockBlocks } from './definitions/harbor/catalog'
import { terrainBlocks } from './definitions/terrain/catalog'
import { woodenVariants } from './definitions/wood/catalog'
import { BlockRegistry } from './registry'

export const blockRegistry = new BlockRegistry([
  ...basicBlocks, ...terrainBlocks, ...geologicalBlocks, ...forageBlocks, ...dockBlocks,
  ...doorKinds, ...decorativeBlocks, ...architectureBlocks, ...woodenVariants,
])

/** Hot paths index the shared state objects directly by their persisted IDs. */
export const blocks = blockRegistry.byId
export const catalog = blockRegistry.creativeIds
export const isCreativeMaterial = (id: number) => blocks[id]?.creative ?? false
export const isSolid = (id: number) => blocks[id]?.solid ?? true
export const isTreeTrunk = (id: number) => blocks[id]?.tree === 'trunk'
export const isTreeFoliage = (id: number) => blocks[id]?.tree === 'canopy'
export const isDockBlock = (id: number) => blocks[id]?.dock ?? false
export const isChest = (id: number) => blocks[id]?.use === 'chest'
export const isTorch = (id: number) => blocks[id]?.render === 'torch'
export const isCampfire = (id: number) => blocks[id]?.render === 'campfire'
