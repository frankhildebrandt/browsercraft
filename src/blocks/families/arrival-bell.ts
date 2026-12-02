import { Block as B, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import { DecorativeBlock } from './decorative-block'

const bellBody: BoxParts = [
  [[.41, .83, .4], [.59, 1, .6]], [[.30, .65, .29], [.70, .83, .71]],
  [[.22, .45, .22], [.78, .68, .78]], [[.16, .29, .16], [.84, .48, .84]],
  [[.07, .19, .07], [.93, .3, .93]],
]

function bell(swung: boolean): BoxParts {
  return [...bellBody, swung ? [[.56, .08, .43], [.71, .24, .57]] : [[.43, .06, .43], [.57, .21, .57]]]
}

/** The thawed bell swings between two sounding positions on successive strokes. */
export class ArrivalBell extends DecorativeBlock {
  constructor() {
    super(B.ArrivalBell, 'Ankunftsglocke · anschlagen', '#ca9b58', {
      category: 'metal', pattern: 'beatenCopper', shape: bell(false), build: false, drop: Item.CopperIngot,
      useReplacement: B.ArrivalBell + 1, useTone: 392, toneVoice: 'bowl',
    })
  }
  override get stateCount() { return 2 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = bell(true)
    return this.secondaryState(offset, { useReplacement: this.id }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

export const frozenBell = new DecorativeBlock(B.FrozenArrivalBell, 'Vereiste Ankunftsglocke', '#9ad9ef', {
  category: 'metal', pattern: 'rimePrism', build: false, drop: Item.CopperIngot,
  shape: [...bell(false), [[.13, .02, .13], [.23, .32, .23]], [[.7, 0, .64], [.8, .37, .74]]],
})

/** Opening the copper flue frees the bell hanging directly above it. */
export function glacierDamper(open: boolean) {
  return new DecorativeBlock(open ? B.OpenGlacierDamper : B.GlacierDamper,
    open ? 'Warmer Luftzug' : 'Wärmeschacht · Zug öffnen', open ? '#e5a450' : '#68828c', {
      category: 'metal', pattern: open ? 'beatenCopper' : 'lattice', build: false, drop: Item.CopperIngot,
      shape: [[[.06, 0, .06], [.94, .18, .94]], [[.23, .18, .23], [.77, .31, .77]],
        [[.42, .3, .42], [.58, open ? .75 : .46, .58]], [[.18, open ? .72 : .43, .36], [.82, open ? .82 : .53, .64]]],
      useReplacement: open ? undefined : B.OpenGlacierDamper,
      useLinks: open ? undefined : [{ offset: [0, 2, 0], from: B.FrozenArrivalBell, to: B.ArrivalBell }],
      useBlockedNotice: 'Über dem Zug fehlt die vereiste Glocke.',
      light: open ? { kind: 'glow', color: 0xffb166, reach: 5, power: 3, height: .6,
        particles: { color: [1, .74, .44], motion: 'mist' }, distant: { color: [1, .58, .26], core: [2, 1.4, .8] } } : undefined,
    })
}
