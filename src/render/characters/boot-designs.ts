import type { GearDesign } from './gear-design'

export const bootDesigns = {
  strapSandal: {
    wraps: true,
    plates: [
      ['lame', 0, .42, 1.06, .28, .72],
      ['ridge', .04, .03, -.98, .31, .88, 'raised'],
      ['lame', -.03, -.30, 1.03, .25, .81],
      ['disc', -.27, .12, .23, .31, .93, 'trim'],
    ], engraving: [[.22, .03, .29, .17], .88],
  },
  spurBoot: {
    lining: [1.03, 1.02, 1.14],
    plates: [
      ['shield', 0, .09, 1.07, .95, .77],
      ['slab', 0, .25, 1.07, .13, .86, 'trim'],
      ['lame', 0, -.39, 1.13, .26, .95], ['disc', -.33, -.37, .27, .23, 1.035, 'raised'],
    ], engraving: [[0, -.041, .49, .25], .77],
  },
  scaleBoot: {
    lining: [.99, 1.05, 1.12],
    plates: [
      ['keel', -.24, .28, .58, .59, .89], ['keel', .24, .28, .58, .59, .89],
      ['keel', 0, .04, .68, .59, .97, 'raised'], ['keel', 0, -.24, .78, .55, 1.04],
      ['hex', 0, -.45, 1.02, .22, 1.10, 'trim'],
    ], engraving: [[0, .047, .35, .25], .97],
  },
  jointBoot: {
    lining: [.98, .99, 1.09],
    plates: [
      ['keel', 0, .193, .99, .88, .91],
      ['lame', 0, -.24, 1.06, .19, 1.01], ['lame', 0, -.34, 1.01, .18, 1.11, 'raised'],
      ['keel', 0, -.436, .92, .24, 1.23], ['slab', 0, -.316, .74, .06, 1.144, 'trim'],
    ], engraving: [[0, .246, .45, .28], .91],
  },
  ridgeBoot: {
    lining: [1.01, 1.06, 1.10],
    plates: [
      ['spur', -.23, .26, -.73, 1.12, .88], ['spur', .23, .26, .73, 1.12, .88],
      ['keel', 0, .16, .39, 1.21, 1.09, 'raised'],
      ['shield', 0, -.42, 1.11, .26, 1.15],
      ['diamond', 0, -.117, .22, .30, 1.14, 'trim'],
    ], engraving: [[0, .274, .22, .42], 1.09],
  },
  blockBoot: {
    lining: [1.13, 1.00, 1.19],
    plates: [
      ['slab', 0, .25, 1.29, .63, .91], ['slab', 0, -.037, 1.22, .28, 1.02, 'raised'],
      ['slab', 0, -.38, 1.34, .33, 1.19],
      ['slab', -.34, -.37, .26, .15, 1.21, 'trim'], ['slab', .34, -.37, .26, .15, 1.21, 'trim'],
    ], engraving: [[0, .22, .70, .37], .91],
  },
} as const satisfies Record<string, GearDesign>
