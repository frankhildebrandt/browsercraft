import { architectureBlocks } from './definitions/architecture/catalog'
import { basicBlocks } from './definitions/basic/catalog'
import { decorativeBlocks } from './definitions/decoration/catalog'
import { doorKinds } from './definitions/doors/catalog'
import { forageBlocks } from './definitions/forage/catalog'
import { geologicalBlocks } from './definitions/geology/catalog'
import { dockBlocks } from './definitions/harbor/catalog'
import { terrainBlocks } from './definitions/terrain/catalog'
import { treeBlocks } from './definitions/trees/catalog'
import { woodenVariants } from './definitions/wood/catalog'
import { BlockRegistry } from './registry'
import metroRailX from './definitions/metro-rail-x'
import metroRailZ from './definitions/metro-rail-z'
import metroCeilingLight from './definitions/metro-ceiling-light'
import { burningLight, lavaLight, lightKinds, type LightEmission } from './light'

export const blockRegistry = new BlockRegistry([
  ...basicBlocks, metroRailX, metroRailZ, metroCeilingLight, ...terrainBlocks, ...geologicalBlocks, ...forageBlocks, ...dockBlocks,
  ...doorKinds, ...decorativeBlocks, ...architectureBlocks, ...woodenVariants, ...treeBlocks,
])

/** Hot paths index the shared state objects directly by their persisted IDs. */
export const blocks = blockRegistry.byId
/** Include lava, fires and emitters that only exist in active or oriented states. */
export const lightEmissions = [...new Set([
  burningLight, lavaLight, ...blocks.flatMap(block => [block.light, block.litLight].filter((light): light is LightEmission => Boolean(light))),
])].sort((a, b) => lightKinds.indexOf(a.kind) - lightKinds.indexOf(b.kind))
export const MAX_LIGHT_REACH = Math.max(...lightEmissions.map(light => light.reach))
export const catalog = blockRegistry.creativeIds
export const isCreativeMaterial = (id: number) => blocks[id]?.creative ?? false
export const isSolid = (id: number) => blocks[id]?.solid ?? true
export const isTreeTrunk = (id: number) => blocks[id]?.tree === 'trunk'
export const isTreeFoliage = (id: number) => blocks[id]?.tree === 'canopy'
export const isDockBlock = (id: number) => blocks[id]?.dock ?? false
export const isChest = (id: number) => blocks[id]?.use === 'chest'
export const isTorch = (id: number) => blocks[id]?.render === 'torch'
export const isCampfire = (id: number) => blocks[id]?.render === 'campfire'
