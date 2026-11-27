import { itemInfo } from '../../items/catalog'
import { Block } from '../../world/block-ids'
import { isHandTorch } from '../hand-torch'

/** Whether using the item `held` on the block `target` lights a charge: a torch or firestarter aimed at TNT. */
export const lightsCharge = (held: number, target: number) =>
  target === Block.Tnt && (isHandTorch(held) || itemInfo(held)?.tool?.kind === 'firestarter')
