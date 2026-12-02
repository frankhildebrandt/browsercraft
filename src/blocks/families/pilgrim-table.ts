import { Block as B, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections } from '../geometry'
import { DecorativeBlock } from './decorative-block'

/** Stepped, chamfered courses keep the flared rim and foot legible at table height. */
function dishCourse(inset: number, bottom: number, top: number): BoxParts {
  const edge = 1 - inset, corner = (edge - inset) * .22
  return [
    [[inset + corner, bottom, inset], [edge - corner, top, edge]],
    [[inset, bottom, inset + corner], [inset + corner, top, edge - corner]],
    [[edge - corner, bottom, inset + corner], [edge, top, edge - corner]],
  ]
}

/** The traveller carries the covered dish from the warmer to the reserved place. */
export function pilgrimBowl(served: boolean) {
  const shape: BoxParts = [
    ...dishCourse(.32, 0, .08), ...dishCourse(.24, .08, .20), ...dishCourse(.16, .20, .32),
    ...dishCourse(.09, .32, .41),
    ...(served ? [] : dishCourse(.16, .41, .47)),
    served ? [[.67, .41, .64], [.91, .465, .71]] : [[.42, .47, .44], [.58, .57, .56]],
  ]
  return new DecorativeBlock(served ? B.ServedPilgrimBowl : B.PilgrimBowl,
    served ? 'Nelas offene Suppenschale' : 'Zugedeckte Pilgerschale', served ? '#c99346' : '#9d513d', {
      category: 'ceramic', pattern: 'glaze', top: served ? 'barleyBroth' : 'rosette',
      shape, harvestByHand: true, build: !served, drop: B.PilgrimBowl,
    })
}

const lamp: BoxParts = [
  [[.20, 0, .2], [.80, .09, .80]], [[.27, .09, .27], [.73, .24, .73]],
  [[.36, .24, .36], [.64, .40, .64]], [[.43, .40, .43], [.57, .54, .57]],
]

function serve(facing: number): BlockUseLink[] {
  const [x, z] = architectureDirections[facing]
  return [{ offset: [x, 0, z], from: B.PilgrimBowl, to: B.ServedPilgrimBowl }]
}

/** The wick can be lit only when the covered bowl stands beside it. */
export class GuestWick extends DecorativeBlock {
  constructor() {
    super(B.GuestWick, 'Nelas Tischlicht · Docht heben', '#957855', {
      category: 'light', pattern: 'polished', shape: lamp, build: false, drop: Item.CopperIngot,
      useReplacement: B.LitGuestWick, useLinks: serve(0),
      useBlockedNotice: 'Nelas Platz ist noch leer. Hol die zugedeckte Pilgerschale aus der Küchentruhe.',
    })
  }
  override get stateCount() { return 4 }
  override stateAt(offset: number): BlockType {
    return offset ? this.secondaryState(offset, { useLinks: serve(offset) }) : this
  }
}

export const litGuestWick = new DecorativeBlock(B.LitGuestWick, 'Nelas Tischlicht · der Platz ist gedeckt', '#ffd888', {
  category: 'light', pattern: 'lantern', shape: [...lamp, [[.4, .54, .4], [.6, .72, .6]], [[.46, .72, .46], [.54, .83, .54]]],
  build: false, drop: Item.CopperIngot, light: { kind: 'torch', color: 0xffc478, power: 6, reach: 8, height: .74,
    distant: { color: [1, .77, .44], core: [2.4, 1.8, 1] } },
})
