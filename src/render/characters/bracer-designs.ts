import type { GearDesign } from './gear-design'

export const bracerDesigns = {
  wristRibbon: {
    wraps: true,
    plates: [
      ['lame', 0, .10, 1.04, .26, .70],
      ['ridge', .14, -.15, -.77, .27, .66], ['disc', .38, .03, .20, .22, .76, 'trim'],
    ], engraving: [[0, .13, .48, .14], .70],
  },
  buckleCuff: {
    lining: [1, .80, 1.07],
    plates: [
      ['slab', 0, .03, 1.03, .77, .74], ['hex', .16, .05, .49, .56, .98, 'trim'],
      ['slab', .16, .05, .27, .34, 1.03],
    ], engraving: [[-.235, .05, .28, .42], .74],
  },
  scaleCuff: {
    lining: [.98, .99, 1.06],
    plates: [
      ['keel', 0, .32, 1.04, .48, .87],
      ['keel', 0, .032, .93, .50, .95, 'raised'], ['keel', 0, -.251, .82, .52, .86],
      ['slab', 0, .412, .61, .075, .925, 'trim'],
    ], engraving: [[0, .07, .46, .21], .95],
  },
  roundBracer: {
    wraps: true,
    plates: [
      ['disc', 0, .02, 1.12, 1.07, .91],
      ['disc', 0, .02, .78, .74, 1.07, 'trim'], ['disc', 0, .02, .54, .51, 1.18],
    ], engraving: [[0, .03, .26, .28], 1.18],
  },
  edgeBracer: {
    lining: [1.02, .99, 1.05],
    plates: [
      ['spur', .17, .12, 1.14, 1.23, .92],
      ['spur', .22, .16, .66, 1.36, 1.115, 'raised'], ['spur', .39, .23, .24, 1.17, 1.22, 'trim'],
    ], engraving: [[.13, .07, .24, .45], 1.115],
  },
  splitBracer: {
    wraps: true,
    plates: [
      ['slab', 0, .36, 1.06, .26, .74], ['slab', 0, -.35, 1.06, .24, .79],
      ['slab', -.27, .0, .17, .81, .88, 'accent'], ['slab', .27, .0, .17, .81, .88, 'accent'],
      ['hex', 0, .0, .30, .32, .96, 'trim'],
    ], engraving: [[0, -.35, .54, .13], .79],
  },
} as const satisfies Record<string, GearDesign>
