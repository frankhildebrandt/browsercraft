import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import { boardApproach } from './board-approach'

/** Reserve the landward track, leaving both sides of the wrack line free for debris. */
export function beachFind(p: IslandPrefab) {
  const side = p.appearance('Fundseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const finish = p.appearance('Strandholz', ['Gebleicht', 'Teerschwarz', 'Frisch'])
  const timber = finish === 'Gebleicht' ? Block.Driftwood : finish === 'Teerschwarz' ? Block.TarredTimber : p.palette.beam
  for (let z = -p.length; z <= 0; z++) p.post(0, 0, z, z === 0 ? timber : Block.Sand)
  p.box(0, 1, -p.length, 0, 2, 0, Block.Air)
  p.place(boardApproach, [0, 0, 0], { start: p.length + 1 }, 2)
  p.post(side, 0, -1, timber)
  return { side, timber }
}
