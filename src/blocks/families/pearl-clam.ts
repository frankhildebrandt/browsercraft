import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import { DecorativeBlock } from './decorative-block'

const base: BoxParts = [[[.1, .02, .15], [.9, .14, .88]], [[.2, .14, .23], [.8, .23, .78]]]
const closed: BoxParts = [...base, [[.13, .22, .2], [.87, .36, .83]], [[.26, .35, .3], [.74, .42, .72]]]
const open: BoxParts = [...base, [[.18, .23, .65], [.82, .42, .86]], [[.28, .42, .7], [.72, .59, .83]],
  [[.36, .22, .36], [.64, .48, .64]]]

/** Open the clam before harvesting the revealed pearl by hand. */
export function pearlClam(uncovered: boolean) {
  return new DecorativeBlock(uncovered ? Block.OpenPearlClam : Block.PearlClam,
    uncovered ? 'Geöffnete Leuchtmuschel' : 'Leuchtmuschel', uncovered ? '#a9e1cd' : '#b48692', {
      category: 'shore', pattern: 'shell', top: uncovered ? 'lens' : undefined, aquatic: true, solid: false,
      shape: uncovered ? open : closed, build: !uncovered, harvestByHand: true,
      useReplacement: uncovered ? Block.PearlClam : Block.OpenPearlClam, drop: uncovered ? Item.BrinePearl : Block.PearlClam,
      light: uncovered ? { kind: 'bloom', color: 0x8cf8db, reach: 13, power: 9, height: .42,
        particles: { color: [.89, 2.25, 1.87] }, distant: { color: [.52, 1, .79], core: [1.34, 2.75, 2.25] } } : undefined,
      ingredients: uncovered ? undefined : [[Item.BrinePearl, 1], [Block.TideLimestone, 1], [Block.PearlShell, 1]],
    })
}
