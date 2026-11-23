import { dockBlocks } from '../blocks/definitions/harbor/catalog'

export const harborFinish = new Map(dockBlocks.flatMap(block =>
  block.finish === undefined ? [] : [[block.id, block.finish] as const]))
