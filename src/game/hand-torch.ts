import { isTorch } from '../blocks/catalog'
import { Block } from '../world/block-ids'
import { woodBase } from '../world/wood-species'

export function isHandTorch(id: number | undefined): id is number {
  return id !== undefined && woodBase(id) === Block.Torch && isTorch(id)
}
