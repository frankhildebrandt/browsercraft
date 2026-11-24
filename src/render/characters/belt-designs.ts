import type { GearDesign } from './gear-design'

export const beltDesigns = {
  cordBelt: {
    wraps: true,
    plates: [
      ['slab', 0, .06, 1.02, .24, .69], ['lame', 0, -.24, .95, .17, .71, 'raised'],
      ['disc', -.12, -.01, .20, .58, .82, 'trim'], ['lame', -.16, -.51, .095, .70, .74],
    ], engraving: [[.25, .066, .28, .14], .69],
  },
  chainBelt: {
    wraps: true,
    plates: [
      ['slab', 0, .01, 1.04, .37, .66, 'shadow'],
      ['hex', -.35, .0, .24, .71, .78], ['hex', -.12, .0, .24, .71, .80, 'raised'],
      ['hex', .12, .0, .24, .71, .80, 'raised'], ['hex', .35, .0, .24, .71, .78],
      ['disc', 0, .0, .17, .66, .92, 'trim'],
    ], engraving: [[.34, .0, .12, .41], .78],
  },
  shieldBelt: {
    wraps: true,
    plates: [
      ['slab', 0, .14, 1.08, .48, .70],
      ['shield', 0, -.15, .51, 1.41, 1.08], ['keel', 0, -.18, .29, 1.09, 1.19, 'trim'],
    ], engraving: [[.14, .06, .16, .27], 1.08],
  },
  braidBelt: {
    wraps: true,
    plates: [
      ['ridge', -.27, .02, .55, .50, .74],
      ['ridge', .27, .02, -.55, .50, .74, 'raised'],
      ['leaf', .03, -.2, .25, .86, .92, 'trim'],
    ], engraving: [[-.27, .037, .32, .23], .74],
  },
} as const satisfies Record<string, GearDesign>
