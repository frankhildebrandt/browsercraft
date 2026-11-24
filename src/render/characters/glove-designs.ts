import type { GearDesign } from './gear-design'

export const gloveDesigns = {
  handWrap: {
    plates: [
      ['lame', 0, .29, .99, .25, .67], ['ridge', -.04, .07, 1.03, .34, .70, 'raised'],
      ['lame', 0, -.19, .95, .30, .66], ['slab', .29, -.076, .18, .21, .75, 'trim'],
    ], engraving: [[0, .065, .46, .21], .70],
  },
  gripGlove: {
    lining: [1.00, 1.01, 1.04],
    plates: [
      ['disc', 0, .10, .97, .76, .75],
      ['slab', -.28, -.30, .17, .37, .79, 'accent'], ['slab', -.09, -.34, .17, .44, .80, 'accent'],
      ['slab', .10, -.34, .17, .44, .80, 'accent'], ['slab', .29, -.30, .17, .37, .79, 'accent'],
      ['lame', -.28, .32, .24, .18, .81, 'trim'],
    ], engraving: [[0, .155, .48, .32], .75],
  },
  scaleGlove: {
    lining: [.98, .98, 1.07],
    plates: [
      ['shield', 0, .21, 1.04, .63, .85],
      ['keel', -.28, -.17, .31, .56, .99], ['keel', 0, -.21, .31, .64, 1.02], ['keel', .28, -.17, .31, .56, .99],
      ['slab', 0, .34, .67, .10, .94, 'trim'],
    ], engraving: [[0, .175, .47, .22], .85],
  },
  fistGlove: {
    lining: [1.01, 1.06, 1.13],
    plates: [
      ['disc', 0, -.04, 1.25, 1.10, .83],
      ['hex', 0, -.04, 1.01, .88, 1.11], ['disc', 0, -.04, .62, .61, 1.22, 'raised'],
      ['slab', 0, -.291, .70, .15, 1.17, 'trim'],
    ], engraving: [[0, .0, .34, .34], 1.22],
  },
  clawGlove: {
    lining: [.99, .99, 1.06],
    plates: [
      ['keel', 0, .125, 1.08, .86, .89],
      ['spur', -.34, -.35, -.20, .69, 1.04, 'trim'], ['spur', -.12, -.42, -.20, .76, 1.07, 'trim'],
      ['spur', .10, -.43, .20, .76, 1.07, 'trim'], ['spur', .32, -.34, .20, .64, 1.04, 'trim'],
      ['leaf', 0, .175, .28, .43, 1.01, 'raised'],
    ], engraving: [[.22, .14, .24, .27], .89],
  },
  sealGlove: {
    lining: [.99, 1.02, 1.06],
    plates: [
      ['slab', 0, .0, 1.14, 1.01, .89],
      ['hex', 0, .09, .72, .69, 1.14, 'trim'], ['diamond', 0, .09, .47, .53, 1.21],
      ['slab', -.41, -.23, .17, .43, .99, 'raised'], ['slab', .41, -.23, .17, .43, .99, 'raised'],
    ], engraving: [[0, .09, .24, .28], 1.21],
  },
} as const satisfies Record<string, GearDesign>
