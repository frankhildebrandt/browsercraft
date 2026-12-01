import { Block as B } from '../../world/block-ids'
import { DecorativeBlock } from './decorative-block'

export const POST_LIFT_RISE = 12

/** Send the sealed manifest between two stops; its weight lifts the loft's parcel shutter. */
export function ferryLetter(arrived: boolean) {
  const other = arrived ? -POST_LIFT_RISE : POST_LIFT_RISE
  return new DecorativeBlock(arrived ? B.ArrivedFerryLetter : B.FerryLetter,
    arrived ? 'Quittierter Fährbrief · zurückschicken' : 'Fährbrief im Seilkorb · hinaufschicken', '#956a43', {
      category: 'interior', pattern: 'weave', top: 'waxLetter', build: false, drop: B.RopeCoil,
      shape: [[[.14, 0, .14], [.86, .12, .86]], [[.05, .12, .05], [.95, .48, .95]]],
      useReplacement: B.RopeCoil,
      useLinks: [
        { offset: [0, other, 0], from: B.RopeCoil, to: arrived ? B.FerryLetter : B.ArrivedFerryLetter },
        { offset: [0, (arrived ? 0 : POST_LIFT_RISE) - 1, 0],
          from: arrived ? B.Air : B.PaintedCedar, to: arrived ? B.PaintedCedar : B.Air },
      ],
      useBlockedNotice: 'Das Seil stockt. Prüfe Gegenstation und Fährfach.',
    })
}
