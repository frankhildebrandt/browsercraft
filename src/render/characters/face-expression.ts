import { beastFur } from './beast-profile'
import { eyeColors, hairColors } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'
import { fitBasaltBeard } from './compact-profile'
import { eyebrowProfile } from './eyebrow-profile'
import type { HeadShape } from './folk-shapes'
import { folkMeshes } from './folk-mesh-data'
import { graveSkin } from './grave-profile'
import { shade } from './pixel-mesh'
import { portraitMeshes } from './portrait-mesh-data'
import { faceDecal, fitFacialRelief, lipColors } from './portrait-relief'
import { sculptEyes } from './sculpted-eyes'
import type { EyeSocket } from './sculpted-eyes'
import { fitLowerCanines } from './tusk-profile'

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
  const { anatomy, width: w, height: h, hair, skin, feminine, human, elf, ox, tusked, compact, coastal, beast } = head
  const landmarks = human ?? elf ?? ox ?? tusked ?? compact ?? coastal ?? beast
  const eye = eyeShapes[f.eyes]
  const grave = anatomy === 'bone'
  const relief = grave ? .001 : .0025
  const wayfarer = anatomy === 'human'
  const eyeW = w * eye.width * (wayfarer ? 1.14 : 1) * (feminine ? 1.07 : .98) * (ox ? .86 : beast?.eyeSpan ?? 1)
  const selectedIris = eyeColors[f.iris][1]
  const lynx = beast?.lynx
  const iris = lynx ? shade(selectedIris, .68).lerp(shade(0xae734a, .81), .33) : selectedIris
  const brow = browColor(hair, skin)
  if (wayfarer) brow.lerp(shade(hair, .70), .45)
  if (beast) brow.lerp(shade(skin, lynx ? .66 : .53), lynx ? .62 : .39)
  if (coastal?.reptile) brow.lerp(shade(skin, .89), .79)
  if (ox) brow.lerp(shade(skin, .70), .57)
  const ash = grave ? graveSkin(skin) : undefined
  const shadow = shade(skin, grave ? .57 : .63)
  const white = beast ? (lynx ? shade(iris, .43) : shade(iris, .66).lerp(shade(0xa68d76, .82), .51))
    : grave ? 0xb9aa99 : ox ? 0xbba78d : anatomy === 'stone' ? 0xc1b7a7 : eye.shadow >= 2 ? 0xc6b7a6 : 0xddd3c3
  const colors = [white, shade(white, .81), shade(iris, .59), iris, shade(iris, lynx ? 1.08 : grave ? 1.15 : 1.22),
    0x242233, lynx ? 0xccaf8a : grave ? 0xd8c8ae : 0xf3e2c7, ash?.[1] ?? skin, ash?.[4] ?? shade(skin, eye.shadow ? .87 : .94),
    shade(skin, .71).lerp(brow, .17), shade(skin, 1.01)]
  if (wayfarer) {
    colors[8] = shade(skin, .89)
    colors[9] = brow.clone().lerp(shade(skin, .57), .43)
    colors[10] = shade(skin, .91).lerp(shade(0xb57c74, .83), .26)
  }
  if (ash) {
    brow.lerp(ash[0], .37)
    colors[9] = shade(ash[0], .73)
    colors[10] = shade(ash[3], .82).lerp(shade(0xa17a6c, .88), .36)
  }
  if (beast) {
    colors[8] = shade(skin, .83)
    colors[9] = shade(0x46332c, .76).lerp(shade(skin, .48), .35)
    colors[10] = shade(skin, .79).lerp(shade(0x6c5347, .88), .24)
  }
  const sockets: EyeSocket[] = []
  for (const side of [-1, 1]) {
    const x = side * w * (landmarks?.eyeX ?? .218)
    const y = h * ((landmarks?.eyeY ?? .575) + (f.eyes === 6 ? side * .021 : 0))
    const eyeH = h * eye.height * (feminine ? 1.13 : .93) * (f.eyes === 6 && side === -1 ? .75 : 1)
      * (anatomy === 'troll' ? .88 : anatomy === 'gnome' ? .92 : beast?.eyeHeight ?? 1)
    const tilt = eye.tilt + (anatomy === 'elf' || anatomy === 'lynx' ? .16 : anatomy === 'ox' ? -.09 : anatomy === 'troll' ? .06 : 0)
    sockets.push({ side, x, y, width: eyeW, height: eyeH, tilt })
    const browY = y + eyeH * (beast ? .50 : .55)
      + h * (f.brows ? .049 : eye.lift) * (ox ? .65 : beast ? .91 : 1)
    const browTone = lynx ? brow.clone().lerp(shade(skin, .88), .72) : brow
    eyebrowProfile(head, f.brows || eye.shape, side, x, lynx ? browY - h * .007 : browY, eyeW * (ox ? 1.14 : 1.24),
      browTone, lynx || ox ? .001 : relief, f.brows ? 0 : eye.brow * 13, lynx || ox ? .57 : grave ? .72 : 1)
    if (f.eyes === 5) faceDecal(head, side * w * .064, y + eyeH * .54, w * .043, h * .074, shadow, relief, lids)
  }
  return sculptEyes(head, sockets, colors, .0007, f.eyes === 2)
}

const mouthWidth = [.26, .27, .21, .32, .29, .38, .29, .24]
const oxMouthWidth = [.86, .88, .69, .92, .83, .89, .86, .76]
const mouths = [portraitMeshes.mouth0, portraitMeshes.mouth1, portraitMeshes.mouth2, portraitMeshes.mouth3,
  portraitMeshes.mouth4, portraitMeshes.mouth5, portraitMeshes.mouth6, portraitMeshes.mouth7]
const oxMouthCurves = [[0, 0, 1], [.14, 0, 1.08], [-.035, 0, .89], [.15, 0, 1.17],
  [-.13, 0, 1.06], [.045, 0, 1.21], [.058, .21, 1.05], [-.068, .026, .91]]

function muzzleLips(style: number, reptile: boolean) {
  const [corner, skew, fullness] = oxMouthCurves[style]
  const source = reptile ? (style === 5 ? folkMeshes.oxLipsTeeth : folkMeshes.oxLips)
    : (style === 5 ? folkMeshes.bovineLipsTeeth : folkMeshes.bovineLips)
  const points = source.points.map((value, i) => {
    if (i % 3 !== 1) return value
    const x = source.points[i - 1] * 2
    return value * fullness + (corner + (reptile ? .34 : 0)) * x * x + skew * x
  })
  return { points, triangles: source.triangles }
}

export function mouthExpression(head: HeadShape, f: Features) {
  const { mesh, anatomy, width: w, height: h, skin, muzzle, feminine, human, elf, tusked, compact, coastal, beast } = head
  const grave = anatomy === 'bone'
  const style = f.mouth
  const ox = anatomy === 'ox' && muzzle
  const broadMouth = (anatomy === 'ox' || coastal?.reptile) && muzzle
  const width = broadMouth ? muzzle.width * oxMouthWidth[style]
    : (muzzle ? muzzle.width * 1.56 : w) * mouthWidth[style] * (feminine ? .98 : 1.06)
      * (elf?.mouthWidth ?? tusked?.mouthWidth ?? compact?.mouthWidth ?? coastal?.mouthWidth ?? beast?.mouthWidth ?? (grave ? .94 : anatomy === 'human' ? 1.30 : 1))
  const base = broadMouth ? muzzleLips(style, !!coastal?.reptile) : mouths[style]
  const form = beast?.lynx ? { ...base, points: base.points.map((value, i) => i % 3 === 1
    ? value - .101 * Math.exp(-95 * base.points[i - 1] ** 2) : value) } : base
  const lipHeight = h * (beast ? .112 : broadMouth ? (ox ? .168 : .092) : muzzle ? .15 : grave ? .138 : anatomy === 'human' ? .210 : .17)
  const mouthY = muzzle?.y ?? h * (elf?.mouthY ?? human?.mouthY ?? tusked?.mouthY ?? compact?.mouthY ?? coastal?.mouthY ?? .214)
  const fitted = fitFacialRelief(form,
    [width, lipHeight, ox ? .017 : beast?.lynx ? .0042 : beast ? .0061 : muzzle ? .006 : anatomy === 'human' ? .016 : human || tusked || compact ? .010 : .008], mouthY,
    muzzle?.surface.frontAt ?? head.surface.frontAt, beast ? .001 : .00016)
  const mouthSkin = grave ? graveSkin(skin)[1].getHex() : anatomy === 'stone' ? shade(skin, .82).getHex() : skin
  const colors = lipColors(mouthSkin, false)
  if (ox) {
    colors[0] = shade(skin, .74).lerp(shade(0x795747, .76), .24)
    colors[2] = shade(skin, .88).lerp(shade(0x9d7560, .80), .13)
    colors[4] = shade(skin, .23)
    colors[6] = shade(skin, .95)
  }
  if (beast) {
    const light = beastFur(skin, beast)[3]
    colors[0] = shade(colors[0], 1).lerp(light, .52)
    colors[1] = shade(colors[1], 1).lerp(light, .62)
    colors[2] = shade(light, .96)
    colors[3] = light
    colors[4] = shade(skin, .48).lerp(shade(0x48352c, .77), .41)
    colors[6] = shade(light, .98)
  }
  if (anatomy === 'human') {
    const vermilion = shade(skin, .84).lerp(shade(0xa95d53, .91), .29)
    colors[0] = vermilion
    colors[1] = shade(vermilion, .85)
    colors[2] = shade(vermilion, 1.11)
    colors[6] = shade(skin, 1).lerp(vermilion, .63)
  }
  mesh.sculpt(fitted, [0, 0, 0], [1, 1, 1], colors, 'matte', true, anatomy === 'human' || !!ox || !!beast?.lynx)
  if (tusked) fitLowerCanines(head, tusked, form, width, mouthY, lipHeight)
  if (compact?.dwarf && f.beard > 1) fitBasaltBeard(head, f.beard, hairColors[f.beardColor][1], form, width, mouthY, lipHeight)
}
