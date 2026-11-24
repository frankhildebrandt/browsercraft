import { eyeColors } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'
import { eyebrowProfile } from './eyebrow-profile'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import { faceDecal } from './portrait-relief'

type Features = Appearance['features']

const eyeShapes = [
  { width: .17, height: .113, brow: 0, lift: .060, shadow: 0 },
  { width: .19, height: .069, brow: .012, lift: .043, shadow: 0 },
  { width: .21, height: .151, brow: -.012, lift: .067, shadow: 0 },
  { width: .18, height: .087, brow: .025, lift: .034, shadow: 1 },
  { width: .183, height: .065, brow: .047, lift: .018, shadow: 2 },
  { width: .209, height: .085, brow: .063, lift: .015, shadow: 2 },
  { width: .194, height: .078, brow: .027, lift: .039, shadow: 1 },
  { width: .184, height: .056, brow: -.026, lift: .017, shadow: 3 },
] as const

function browColor(hair: number, skin: number) {
  return shade(skin, .38).lerp(shade(hair, .57), .45)
}

const lids = [[-.5, 0], [-.29, -.47], [.25, -.44], [.5, .02], [.27, .48], [-.28, .5]] as const
const irisShape = [[-.5, 0], [-.33, -.4], [0, -.5], [.33, -.4], [.5, 0], [.33, .4], [0, .5], [-.33, .4]] as const

/** Follow the sculpted eye sockets and keep each expression readable in the world. */
export function eyeExpression(head: HeadShape, f: Features) {
  const { anatomy, width: w, height: h, hair, skin, feminine } = head
  const eye = eyeShapes[f.eyes]
  const bone = anatomy === 'bone'
  const relief = bone ? .009 : .003
  const eyeW = w * eye.width * (feminine ? 1.07 : .98)
  const irises = eyeColors[f.iris][1]
  const brow = browColor(hair, skin)
  const shadow = shade(skin, bone ? .23 : .50)
  for (const side of [-1, 1]) {
    const x = side * w * .218
    const y = h * (.575 + (f.eyes === 6 ? side * .021 : 0))
    const eyeH = h * eye.height * (feminine ? 1.13 : .93) * (f.eyes === 6 && side === -1 ? .75 : 1)
    const browH = h * (eye.shadow >= 2 ? .064 : .049) * (feminine ? .72 : 1)
    const lidShade = shade(skin, eye.shadow === 3 ? .53 : eye.shadow ? .63 : .43)
    faceDecal(head, x, y - h * .008, eyeW * 1.14, eyeH * 1.24, lidShade, relief, lids)
    faceDecal(head, x, y, eyeW, eyeH, bone ? shade(skin, .18) : eye.shadow >= 2 ? 0xcac3ad : 0xeee6d7, relief + .002, lids)
    faceDecal(head, x - side * eyeW * .052, y, eyeW * .54, eyeH, irises, relief + .0035, irisShape)
    faceDecal(head, x - side * eyeW * .055, y - .002, eyeW * .24, eyeH * .72,
      bone ? shade(irises, 1.73) : 0x242233, relief + .0045, irisShape)
    if (eye.shadow < 2) faceDecal(head, x - .006, y + eyeH * .2, .008, .008, 0xfff9e3, relief + .006, irisShape)
    if (f.brows) eyebrowProfile(head, f.brows, side, x, y + eyeH * .52 + h * .048, eyeW * 1.26, brow, relief)
    for (const step of [-1, 0, 1]) {
      const bx = x + side * step * eyeW * .34
      if (!f.brows) {
        const by = y + eyeH * .56 + h * (eye.lift + eye.brow * step)
        faceDecal(head, bx, by, eyeW * .37, browH * (step === 0 ? 1 : .77), brow, relief, lids)
      }
      if (eye.shadow === 2 || eye.shadow === 3) {
        const crease = y + eyeH * (.44 + step * (eye.shadow === 2 ? .37 : -.23))
        faceDecal(head, bx, crease, eyeW * .35, h * .028, shadow, relief + .005, lids)
      }
    }
    if (f.eyes === 5) faceDecal(head, side * w * .064, y + eyeH * .54, w * .043, h * .074, shadow, relief, lids)
  }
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
