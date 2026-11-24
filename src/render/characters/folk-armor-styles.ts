import type { FolkId } from '../../characters/catalog'
import type { ArmorStyle } from './folk-plate'

export const folkArmorStyles: Record<FolkId, ArmorStyle> = {
  human: {
    shoulders: [
      ['slab', .18, .30, 1.13, .60, .76], ['slab', .12, .47, 1.05, .20, .81, 'raised'],
      ['shield', .17, -.18, 1.02, .58, .80], ['slab', .19, .24, .81, .047, .83, 'trim'],
    ],
    shoulderEngraving: [[.17, -.13, .43, .20], .80],
    insignia: 'shield', crest: ['slab', 0, .33, .65, .14, .71, 'trim'], cheeks: 'slab',
  },
  tusk: {
    shoulders: [
      ['ridge', .20, .22, 1.22, .90, .81], ['spur', .38, .60, 1.02, 1.17, .88],
      ['spur', .54, .87, .57, .75, .93, 'trim'], ['ridge', .19, -.22, .96, .51, .85, 'shadow'],
      ['slab', .20, .17, .63, .10, .91, 'accent'],
    ],
    shoulderEngraving: [[.36, .51, .26, .31], .88], smallerSide: .75,
    insignia: 'spur', crest: ['ridge', -.11, .49, .43, .42, .78, 'trim'], cheeks: 'spur',
  },
  gnome: {
    shoulders: [
      ['disc', .22, .20, 1.24, 1.17, .79], ['disc', .22, .20, .76, .73, .90, 'accent'],
      ['hex', .22, .20, .46, .43, .97, 'raised'], ['slab', .75, .20, .22, .21, .85, 'trim'],
      ['slab', .22, .73, .22, .21, .85, 'trim'], ['slab', -.31, .20, .22, .21, .85, 'trim'],
    ],
    shoulderEngraving: [[.22, .20, .26, .24], .97],
    insignia: 'disc', crest: ['disc', 0, .34, .28, .37, .92, 'trim'], cheeks: 'hex',
  },
  dwarf: {
    shoulders: [
      ['slab', .22, .28, 1.40, .78, .76], ['slab', .26, .48, 1.31, .25, .89, 'raised'],
      ['slab', .20, .044, 1.21, .35, .83, 'accent'], ['slab', .16, -.18, 1.02, .24, .81],
      ['slab', .22, .46, 1.02, .071, .92, 'trim'],
    ],
    shoulderEngraving: [[.20, -.18, .53, .15], .81],
    insignia: 'slab', crest: ['slab', 0, .34, .80, .15, .83, 'trim'], cheeks: 'slab',
  },
  elf: {
    finish: 'matte',
    shoulders: [
      ['wing', .30, .51, 1.37, .99, .73], ['leaf', .19, .12, .95, .69, .81, 'accent'],
      ['spur', .55, .78, .69, .74, .83, 'raised'], ['spur', .44, .60, .26, .57, .91, 'trim'],
    ],
    shoulderEngraving: [[.17, .12, .39, .22], .81],
    insignia: 'leaf', crest: ['leaf', 0, .39, .21, .49, .83, 'trim'], cheeks: 'leaf',
  },
  ox: {
    shoulders: [
      ['disc', .20, .15, 1.20, 1.02, .75], ['hex', .25, .14, .84, .68, .88, 'accent'],
      ['wing', .46, .565, .72, .64, .86, 'trim'], ['spur', .70, .902, .36, .57, .79, 'trim'],
      ['disc', .26, .12, .32, .36, .96, 'trim'],
    ],
    shoulderEngraving: [[.25, .44, .32, .16], .88],
    insignia: 'disc', crest: ['hex', 0, .30, .39, .26, .87, 'trim'], cheeks: 'hex',
  },
  bone: {
    finish: 'matte',
    shoulders: [
      ['keel', .19, .089, 1.14, 1.02, .78],
      ['spur', .35, .30, .80, .73, .88, 'trim'], ['spur', .16, .05, .84, .69, .96, 'trim'],
      ['spur', -.02, -.21, .80, .60, .95, 'trim'],
    ],
    shoulderEngraving: [[.31, -.1, .24, .28], .78],
    insignia: 'keel', crest: ['spur', 0, .42, .48, .37, .84, 'trim'], cheeks: 'keel',
  },
  star: {
    shoulders: [
      ['diamond', .22, .26, 1.18, 1.28, .81], ['diamond', .39, .55, .69, 1.31, .99, 'raised'],
      ['diamond', .57, .78, .26, .91, 1.05, 'accent'],
      ['diamond', -.11, .47, .25, .71, .94, 'trim'], ['diamond', .37, .36, .29, .58, 1.16, 'trim'],
    ],
    shoulderEngraving: [[.38, .68, .27, .31], .99],
    insignia: 'diamond', crest: ['diamond', 0, .53, .29, .55, .88, 'trim'], cheeks: 'diamond',
  },
  troll: {
    finish: 'matte',
    shoulders: [
      ['lame', .23, -.06, 1.20, .74, .76],
      ['fan', .53, .38, 1.05, 1.05, .87, 'accent'], ['spur', .56, .72, .47, .72, .82, 'raised'],
      ['spur', .32, .64, .26, .664, .93, 'trim'], ['lame', .16, -.10, .63, .26, .84, 'raised'],
    ],
    shoulderEngraving: [[.53, .40, .37, .25], .87], smallerSide: .73,
    insignia: 'fan', crest: ['spur', .126, .36, .245, .52, .78, 'trim'], cheeks: 'lame',
  },
  kobold: {
    shoulders: [
      ['hex', .15, .19, 1.06, .83, .79], ['slab', .18, .23, .93, .66, .872, 'accent'],
      ['slab', .18, .23, .072, .65, .98, 'trim'], ['slab', .18, .47, .86, .094, .98, 'raised'],
      ['slab', .18, -.005, .86, .094, .98, 'raised'],
    ],
    shoulderEngraving: [[.34, .22, .22, .29], .872],
    insignia: 'hex', crest: ['hex', 0, .25, .35, .34, 1.05, 'trim'], cheeks: 'slab',
  },
  satyr: {
    finish: 'matte',
    shoulders: [
      ['spur', .21, .42, 1.23, 1.15, .79], ['ridge', .28, .15, 1.04, .61, .87],
      ['spur', .52, .65, .66, 1.01, .93, 'raised'], ['spur', .31, .55, .29, .78, .97, 'trim'],
    ],
    shoulderEngraving: [[.22, .2, .29, .23], .87], smallerSide: .87,
    insignia: 'ridge', crest: ['spur', .14, .45, .27, .56, .79, 'trim'], cheeks: 'spur',
  },
  reef: {
    shoulders: [
      ['fan', .35, .21, 1.42, 1.20, .76], ['wing', .56, .53, .93, .87, .83, 'accent'],
      ['fan', .37, .03, .97, .83, .89], ['spur', .60, .51, .45, .57, .91, 'trim'],
      ['disc', .25, -.12, .23, .29, .98, 'trim'],
    ],
    shoulderEngraving: [[.40, .16, .37, .28], .89],
    insignia: 'fan', crest: ['fan', 0, .37, .43, .42, .81, 'trim'], cheeks: 'fan',
  },
  scale: {
    shoulders: [
      ['keel', .22, .236, 1.15, 1.07, .79], ['keel', -.065, .32, .51, .80, .93],
      ['keel', .30, .416, .57, 1.04, .90, 'raised'], ['spur', .60, .54, .58, 1.10, .87],
      ['diamond', .45, .45, .16, .73, .97, 'trim'],
      ['keel', .15, -.261, .58, .46, .86, 'shadow'],
    ],
    shoulderEngraving: [[.23, .40, .17, .30], .90],
    insignia: 'spur', crest: ['spur', .087, .48, .27, .61, .82, 'trim'], cheeks: 'keel',
  },
  spore: {
    finish: 'matte',
    shoulders: [
      ['disc', .18, .21, 1.55, .87, .70], ['disc', .25, .33, 1.29, .83, .86],
      ['fan', .23, -.06, .88, .52, .82, 'accent'], ['disc', .61, .44, .24, .21, .90, 'trim'],
      ['disc', .13, .48, .20, .15, .89, 'trim'],
    ],
    shoulderEngraving: [[.24, .26, .45, .32], .86],
    insignia: 'disc', crest: ['disc', 0, .32, .52, .24, .78, 'trim'], cheeks: 'fan',
  },
  stone: {
    finish: 'matte',
    shoulders: [
      ['slab', .13, .172, 1.03, 1.01, .75], ['slab', .38, .37, .88, .85, .84],
      ['slab', .58, .54, .76, .61, .93, 'raised'], ['ridge', .47, .03, .71, .45, .99],
      ['slab', .57, .49, .41, .075, 1.02, 'trim'],
    ],
    shoulderEngraving: [[.43, .10, .30, .16], .99], smallerSide: .77,
    insignia: 'ridge', crest: ['ridge', 0, .33, .66, .24, .84, 'trim'], cheeks: 'ridge',
  },
  lynx: {
    shoulders: [
      ['keel', .14, .123, .98, .94, .76],
      ['wing', .46, .48, 1.18, .83, .83],
      ['spur', .66, .621, .62, .65, .87, 'raised'],
      ['wing', .37, .235, .86, .41, .91, 'accent'],
      ['spur', .55, .43, .32, .53, .95, 'trim'],
    ],
    shoulderEngraving: [[.42, .22, .34, .13], .91], smallerSide: .61,
    insignia: 'leaf', crest: ['diamond', 0, .30, .24, .40, .83, 'trim'], cheeks: 'leaf',
  },
}
