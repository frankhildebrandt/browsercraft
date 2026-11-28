import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { terraceSteps } from '../terrace-steps'

/** Deck, pier, parapet and matching oriented stair for a continuous route. */
const routes = {
  timber: [B.Boards, B.Log, B.OakFence, B.OakStairs],
  harbor: [B.TarredTimber, B.DockTimber, B.CopperFence, B.OakStairs],
  grove: [B.BirchBoards, B.RootWicker, B.BirchFence, B.BirchStairs],
  citadel: [B.CrownPaving, B.CrownAshlar, B.StoneBridgeParapet, B.CrownStairs],
  desert: [B.Sandstone, B.SandstoneAshlar, B.SandstoneBridgeParapet, B.SandstoneStairs],
  vault: [B.RunePavement, B.CryptMasonry, B.SlateBridgeParapet, B.CryptStairs],
  marble: [B.MarbleTiles, B.Marble, B.CopperFence, B.MarbleStairs],
} as const

type Route = { width: number; finish: keyof typeof routes }

export function stairFlight(p: PrefabBuilder, { width, rise, finish }: Route & { rise: number }) {
  const [, base, , stair] = routes[finish]
  terraceSteps(p, { width, rise, base, stair })
}

/** Span local positive Z. Rails stand outside the clear width on supported edge beams. */
export function beamBridge(p: PrefabBuilder, { width, length, finish }: Route & { length: number }) {
  const [deck, pier, rail] = routes[finish]
  p.box(0, 0, 0, width - 1, 0, length - 1, deck)
  for (const x of [-1, width]) {
    p.box(x, 0, 0, x, 0, length - 1, pier)
    p.box(x, 1, 0, x, 1, length - 1, rail)
    for (let z = 0; z < length - 1; z += 4) p.post(x, -1, z, pier)
    p.post(x, -1, length - 1, pier)
  }
}
