import { eyeColors } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'
import { eyebrowProfile } from './eyebrow-profile'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import { faceDecal } from './portrait-relief'
import { sculptEyes } from './sculpted-eyes'
import type { EyeSocket } from './sculpted-eyes'

type Features = Appearance['features']

const eyeShapes = [
  { width: .17, height: .113, brow: .00, lift: .060, tilt: .08, shape: 2, shadow: 0 },
  { width: .19, height: .069, brow: .012, lift: .043, tilt: .15, shape: 5, shadow: 0 },
  { width: .21, height: .151, brow: -.012, lift: .067, tilt: .04, shape: 2, shadow: 0 },
  { width: .18, height: .087, brow: .025, lift: .040, tilt: .23, shape: 1, shadow: 1 },
  { width: .183, height: .065, brow: .047, lift: .033, tilt: .35, shape: 3, shadow: 2 },
  { width: .209, height: .085, brow: .063, lift: .036, tilt: .42, shape: 4, shadow: 2 },
  { width: .194, height: .078, brow: .027, lift: .045, tilt: .16, shape: 1, shadow: 1 },
  { width: .184, height: .056, brow: -.026, lift: .031, tilt: -.26, shape: 2, shadow: 3 },
  { width: .199, height: .094, brow: -.015, lift: .047, tilt: -.09, shape: 2, shadow: 0 },
] as const

function browColor(hair: number, skin: number) {
  return shade(skin, .38).lerp(shade(hair, .57), .45)
}

const lids = [[-.5, 0], [-.29, -.47], [.25, -.44], [.5, .02], [.27, .48], [-.28, .5]] as const

/** Follow the sculpted eye sockets and keep each expression readable in the world. */
export function eyeExpression(head: HeadShape, f: Features) {
  const { anatomy, width: w, height: h, hair, skin, feminine } = head
  const eye = eyeShapes[f.eyes]
  const bone = anatomy === 'bone'
  const relief = bone ? .007 : .0025
  const eyeW = w * eye.width * (feminine ? 1.07 : .98)
  const iris = eyeColors[f.iris][1]
  const brow = browColor(hair, skin)
  const shadow = shade(skin, bone ? .23 : .63)
  const white = bone ? shade(skin, .18) : eye.shadow >= 2 ? 0xd6c9b0 : 0xeee6d7
  const colors = [white, shade(white, .72), shade(iris, .48), iris, shade(iris, 1.29),
    bone ? shade(iris, 1.73) : 0x242233, 0xfff9e3, skin, shade(skin, eye.shadow ? .76 : .88),
    shade(skin, bone ? .43 : .57).lerp(brow, .24), shade(skin, .91)]
  const sockets: EyeSocket[] = []
  for (const side of [-1, 1]) {
    const x = side * w * .218
    const y = h * (.575 + (f.eyes === 6 ? side * .021 : 0))
    const eyeH = h * eye.height * (feminine ? 1.13 : .93) * (f.eyes === 6 && side === -1 ? .75 : 1)
    const tilt = eye.tilt + (anatomy === 'elf' || anatomy === 'lynx' ? .16 : anatomy === 'ox' ? -.09 : 0)
    sockets.push({ side, x, y, width: eyeW, height: eyeH, tilt })
    const browY = y + eyeH * .55 + h * (f.brows ? .049 : eye.lift)
    eyebrowProfile(head, f.brows || eye.shape, side, x, browY, eyeW * 1.24, brow, relief, f.brows ? 0 : eye.brow * 13)
    if (f.eyes === 5) faceDecal(head, side * w * .064, y + eyeH * .54, w * .043, h * .074, shadow, relief, lids)
  }
  return sculptEyes(head, sockets, colors, relief)
}

const mouthWidth = [.23, .25, .16, .34, .32, .39, .31, .22]

export function mouthExpression(head: HeadShape, f: Features) {
  const { mesh, anatomy, width: w, height: h, skin, muzzle, feminine } = head
  const bone = anatomy === 'bone'
  const x = 0
  const y = muzzle ? muzzle.y : h * .218
  const style = f.mouth
  const width = (muzzle ? muzzle.width * 1.38 : w) * mouthWidth[style] * (feminine ? .95 : 1.07)
  const mouth = shade(skin, bone ? .17 : .34)
  const lip = shade(skin, .55)
  const mark = (px: number, py: number, pw: number, ph: number, color = mouth, dz = 0) => {
    const mx = x + px * width, my = y + py * h
    if (muzzle) mesh.pixel(mx, my, muzzle.front + dz, pw * width, ph * h, color)
    else faceDecal(head, mx, my, pw * width, ph * h, color, (bone ? .007 : .004) + dz, lids)
  }
  const corners = style === 1 ? .042 : style === 4 ? -.039 : style === 7 ? -.012 : 0
  const teeth = style === 5 || bone
  mark(0, 0, teeth ? .91 : .70, teeth ? .105 : .041)
  if (feminine && !teeth && !muzzle) mark(0, -.037, .48, .031, shade(skin, .71), .001)
  for (const side of [-1, 1]) {
    const lift = style === 6 ? side * .043 : corners
    mark(side * .446, lift, .24, style === 5 ? .065 : .043, mouth, .001)
    if (style >= 4 && style <= 6) mark(side * .61, lift + .09, .121, .077, lip)
    if (style === 4) mark(side * .34, -.072, .235, .024, lip)
  }
  if (teeth) {
    const enamel = shade(bone ? skin : 0xe9d9bd, bone ? 1.49 : 1)
    for (const col of [-2, -1, 0, 1, 2]) {
      const lift = style === 4 ? -.012 * Math.abs(col) : style === 6 ? col * .012 : 0
      mark(col * .167, lift + .02, .122, .049 * (bone ? .72 + f.traits * .25 : 1), enamel, .002)
    }
  }
}
