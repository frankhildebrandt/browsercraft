import type { GearDesign } from './gear-design'

export const legDesigns = {
  tiedKnee: {
    wraps: true,
    plates: [
      ['lame', 0, .24, 1.03, .65, .67], ['lame', 0, -.13, .96, .34, .76],
      ['slab', 0, -.226, .92, .08, .813, 'trim'],
    ], engraving: [[0, .27, .46, .34], .67],
  },
  sideLeg: {
    lining: [.99, 1.03, 1.06],
    plates: [
      ['lame', -.056, .19, .93, .59, .86, 'shadow'],
      ['shield', .27, .10, .93, 1.00, 1.06], ['ridge', .44, .16, .62, .55, 1.21, 'raised'],
      ['slab', .46, -.173, .43, .079, 1.14, 'trim'],
    ], engraving: [[.22, -.056, .30, .22], 1.06],
  },
  ridgeKnee: {
    lining: [.99, 1.04, 1.06],
    plates: [
      ['shield', 0, .10, 1.07, .83, .88],
      ['keel', 0, -.190, 1.19, .69, 1.18], ['keel', 0, -.172, .43, .61, 1.29, 'raised'],
      ['wing', -.37, -.193, -.34, .31, 1.20, 'trim'], ['wing', .37, -.193, .34, .31, 1.20, 'trim'],
    ], engraving: [[0, .22, .49, .26], .88],
  },
  blockKnee: {
    lining: [1.03, 1.03, 1.08],
    plates: [
      ['slab', 0, .187, 1.13, .66, .88],
      ['slab', 0, -.131, 1.20, .42, 1.17], ['slab', 0, -.28, .91, .16, 1.27, 'raised'],
      ['slab', -.40, -.10, .17, .19, 1.23, 'trim'], ['slab', .40, -.10, .17, .19, 1.23, 'trim'],
    ], engraving: [[0, -.106, .51, .19], 1.17],
  },
} as const satisfies Record<string, GearDesign>
