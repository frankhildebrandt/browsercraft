import { eyeColors } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'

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

/** Stepped brow and eyelid pixels remain readable on the in-world face. */
export function eyeExpression({ mesh, anatomy, width: w, height: h, depth: d, hair, skin, feminine }: HeadShape, f: Features) {
  const eye = eyeShapes[f.eyes]
  const bone = anatomy === 'bone'
  const z = d / 2 + (bone ? .014 : .004)
  const eyeW = w * eye.width * (feminine ? 1.07 : .98)
  const irises = eyeColors[f.iris][1]
  const brow = browColor(hair, skin)
  const shadow = shade(skin, bone ? .23 : .50)
  for (const side of [-1, 1]) {
    const x = side * w * .218
    const y = h * (.575 + (f.eyes === 6 ? side * .021 : 0))
    const eyeH = h * eye.height * (feminine ? 1.13 : .93) * (f.eyes === 6 && side === -1 ? .75 : 1)
    const browH = h * (eye.shadow >= 2 ? .064 : .049) * (feminine ? .72 : 1)
    if (eye.shadow) mesh.pixel(x, y - h * .03, z, eyeW * 1.22, eyeH + .026, shade(skin, eye.shadow === 3 ? .53 : .63))
    mesh.pixel(x, y, z + .001, eyeW, eyeH, bone ? shade(skin, .18) : eye.shadow >= 2 ? 0xcac3ad : 0xeee6d7)
    mesh.pixel(x - side * eyeW * .052, y, z + .002, eyeW * .53, eyeH, irises)
    mesh.pixel(x - side * eyeW * .055, y - .002, z + .003, eyeW * .244, eyeH * .71, bone ? shade(irises, 1.73) : 0x242233)
    if (eye.shadow < 2) mesh.pixel(x - .006, y + eyeH * .20, z + .004, .008, .008, 0xfff9e3)
    for (const step of [-1, 0, 1]) {
      const bx = x + side * step * eyeW * .34
      const by = y + eyeH * .56 + h * (eye.lift + eye.brow * step)
      mesh.pixel(bx, by, z + .006, eyeW * .35, browH, brow)
      if (eye.shadow === 2 || eye.shadow === 3) {
        const crease = y + eyeH * (.44 + step * (eye.shadow === 2 ? .37 : -.23))
        mesh.pixel(bx, crease, z + .005, eyeW * .35, h * .038, shadow)
      }
    }
    if (f.eyes === 5) mesh.pixel(side * w * .064, y + eyeH * .54, z + .005, w * .043, h * .074, shadow)
  }
}

const mouthWidth = [.23, .25, .16, .34, .32, .39, .31, .22]

export function mouthExpression({ mesh, anatomy, width: w, height: h, depth: d, skin, muzzle, feminine }: HeadShape, f: Features) {
  const bone = anatomy === 'bone'
  const x = 0
  const y = muzzle ? muzzle.y : h * .218
  const z = muzzle ? muzzle.front : d / 2 + (bone ? .013 : anatomy === 'dwarf' ? .010 : .008)
  const style = f.mouth
  const width = (muzzle ? muzzle.width * 1.38 : w) * mouthWidth[style] * (feminine ? .95 : 1.07)
  const mouth = shade(skin, bone ? .17 : .34)
  const lip = shade(skin, .55)
  const mark = (px: number, py: number, pw: number, ph: number, color = mouth, dz = 0) =>
    mesh.pixel(x + px * width, y + py * h, z + dz, pw * width, ph * h, color)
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
