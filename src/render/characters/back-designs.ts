import type { GearDesign } from './gear-design'

export const backDesigns = {
  shortCape: {
    plates: [
      ['fan', 0, .0, 1.19, 1.08, .67], ['ridge', .22, -.11, -.53, .77, .79, 'raised'],
      ['slab', 0, .341, .69, .13, .82, 'trim'],
    ], engraving: [[-.17, .16, .45, .35], .67],
  },
  slingBag: {
    lining: [.91, .74, .92],
    plates: [
      ['ridge', .19, .0, -.83, .80, .86], ['lame', .20, .25, .82, .31, .95, 'raised'],
      ['ridge', -.28, .23, .15, .80, .74, 'accent'], ['slab', .31, .10, .16, .22, 1.06, 'trim'],
    ], engraving: [[.23, -.083, .41, .22], .86],
  },
  scaleCape: {
    lining: [.91, .86, .91],
    plates: [
      ['fan', 0, .24, 1.06, .45, .75, 'shadow'],
      ['keel', -.25, .14, .48, .53, .91], ['keel', .25, .14, .48, .53, .91],
      ['keel', 0, -.10, .58, .63, .99, 'raised'],
      ['keel', -.22, -.36, .48, .57, .92], ['keel', .22, -.36, .48, .57, .92],
      ['lame', 0, .34, .72, .13, 1.02, 'trim'],
    ], engraving: [[0, -.06, .31, .31], .99],
  },
  backShield: {
    plates: [
      ['shield', 0, .03, 1.02, .98, .80, 'trim'],
      ['shield', 0, .03, .89, .87, 1.08], ['keel', 0, .0, .42, .83, 1.25, 'raised'],
      ['diamond', 0, .05, .19, .35, 1.34, 'trim'],
    ], engraving: [[.22, .03, .22, .38], 1.08],
  },
  bannerFrame: {
    plates: [
      ['ridge', 0, -.043, .88, 1.03, .66],
      ['slab', 0, .426, 1.13, .095, .80, 'trim'], ['slab', 0, -.42, .75, .075, .736, 'trim'],
      ['disc', -.47, .42, .16, .13, .85, 'trim'], ['disc', .47, .42, .16, .13, .85, 'trim'],
    ], engraving: [[.01, .02, .66, .69], .66],
  },
  wovenPack: {
    lining: [.91, .90, 1.05],
    plates: [
      ['hex', 0, .04, .97, .91, .84], ['disc', 0, .37, 1.05, .29, .96, 'raised'],
      ['slab', 0, -.34, .77, .151, .945, 'trim'],
      ['lame', -.36, .06, .109, .72, .92, 'accent'], ['lame', .36, .06, .109, .72, .92, 'accent'],
    ], engraving: [[0, .042, .67, .59], .84],
  },
} as const satisfies Record<string, GearDesign>
