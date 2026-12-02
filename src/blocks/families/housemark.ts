import { Block as B } from '../../world/block-ids'
import { DecorativeBlock } from './decorative-block'

/** The bound stalks carry the same cut as the family's hanging tally. */
export function markedSheaf(fork: boolean) {
  return new DecorativeBlock(fork ? B.ForkSheaf : B.ArchSheaf, fork ? 'Garbe mit Gabelkerbe' : 'Garbe mit Brückenkerbe', '#cea14d', {
    category: 'rural', pattern: fork ? 'forkMark' : 'archMark', top: 'hay', harvestByHand: true,
    shape: [[[.15, 0, .17], [.85, .27, .83]], [[.24, .27, .23], [.76, .64, .77]],
      [[.16, .64, .17], [.84, .89, .83]], [[.19, .89, .26], [.39, 1, .62]],
      [[.52, .89, .37], [.80, .96, .72]]],
  })
}

/** Stamping the matching sheaf packs it and turns the hanging tally into a receipt lamp. */
export function familyTally(fork: boolean) {
  const mark = fork ? 'Gabelkerbe' : 'Brückenkerbe'
  return new DecorativeBlock(fork ? B.ForkTally : B.ArchTally, mark + ' · Garbe verbuchen', '#845334', {
    category: 'wood', pattern: fork ? 'forkMark' : 'archMark', build: false, drop: B.LarchBoards,
    useReplacement: B.CopperLantern,
    useLinks: [{ offset: [0, -1, 0], from: fork ? B.ForkSheaf : B.ArchSheaf, to: B.HayBale }],
    useBlockedNotice: 'Stell die Garbe mit der ' + mark + ' auf den Sockel unter dem Kerbholz.',
  })
}
