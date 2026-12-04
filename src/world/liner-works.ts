import { Block } from './block-ids'

/** Kind of a smoking funnel crown; kinds 0 to 3 are the states of an engine crank. */
export const SMOKING_CROWN = 4

/** The kind of moving liner machinery a block state stands for, if the renderer animates it. */
export function linerWorksKind(id: number): number | undefined {
  if (id >= Block.EngineCrank && id < Block.EngineCrank + 4) return id - Block.EngineCrank
  if (id === Block.FunnelCrown + 1) return SMOKING_CROWN
}
