import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'

/** Face the find into the submerged fairway and keep the water above the cargo clear. */
export function sunkenQuay(p: IslandPrefab, salvage: number) {
  const side = p.appearance('Ladung', ['Backbord', 'Steuerbord']) === 'Backbord' ? -1 : 1
  const pile = p.appearance('Pfahlholz', ['Lärche', 'Geteert', 'Ausgebleicht'])
  const beam = pile === 'Lärche' ? Block.LarchLog : pile === 'Geteert' ? Block.TarredTimber : Block.Driftwood
  p.box(-1, 1, -4, 1, 3, 4, Block.Water)
  p.post(side, 0, 0, beam)
  p.treasure(side, 1, 0, [{ id: salvage, count: 1 }, { id: Block.RopeCoil, count: 2 }])
  return { side, beam }
}
