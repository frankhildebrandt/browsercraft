import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder } from '../prefab-builder'
import { landwardSteps } from './signal-station/quarters'

/** Face the water along local +Z, leaving a continuous route from the shore at -Z. */
export function shoreTerrace(p: IslandPrefab, w: number, l: number) {
  const { beam, wood } = p.palette
  const stone = p.appearance('Belag', ['Kalkstein', 'Schiffsplanken']) === 'Kalkstein'
  p.box(-w, 0, -l, w, 0, l, stone ? Block.TideLimestone : wood)
  p.box(-w, 1, -l, w, 3, l, Block.Air)
  for (const x of [-w, 0, w]) for (const z of [-l, 0, l]) p.post(x, -1, z, stone ? p.palette.stone : beam)
  p.place(landwardSteps, [0, 0, 0], { run: l + 1 }, 2)
}

/** A clear-span timber frame with roof ties reaching both gables. */
export function timberBay(p: PrefabBuilder, { w, l, height: h }: { w: number; l: number; height: number }) {
  for (const x of [-w, w]) {
    for (const z of [-l, l]) p.box(x, 1, z, x, h, z, p.palette.beam)
    p.box(x, h, -l, x, h, l, p.palette.beam)
  }
  for (const z of [-l, l]) p.box(1 - w, h, z, w - 1, h, z, p.palette.wood)
}
