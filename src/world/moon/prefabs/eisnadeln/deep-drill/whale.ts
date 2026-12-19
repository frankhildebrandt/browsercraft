import { Block as B } from '../../../../block-ids'

/** The glowing star whale seen from above, head towards the stair. `#` is its body, `*` a dark fleck on it, `@` an eye.
 * The empty last row keeps the snout clear of the bank, which would hide it from the stair. */
const whale = [
  ' ##     ## ',
  ' ###   ### ',
  '   #####   ',
  '    ###    ',
  '    #*#    ',
  '   ##*##   ',
  '#  #####  #',
  '##*#####*##',
  ' ####*#### ',
  '  #######  ',
  '  @##*##@  ',
  '  #######  ',
  '   #####   ',
  '           ',
]
const materials: Readonly<Record<string, number>> = { '#': B.FrostBeacon, '*': B.TideMosaic, '@': B.LitLeyRune }

/** Material of the picture on the lake floor, around the middle of the lake. */
export function whaleAt(x: number, z: number) {
  return materials[whale[z + (whale.length >> 1)]?.[x + (whale[0].length >> 1)]]
}
