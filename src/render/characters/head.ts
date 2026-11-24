import { dyes, folk, hairColors, skinColors } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'
import { headwearCatalog } from '../../characters/headwear-catalog'
import { eyeExpression, mouthExpression } from './face-expression'
import { faceProfile } from './face-profile'
import { folkDetails } from './folk-shapes'
import type { HeadShape } from './folk-shapes'
import { PixelMesh, shade } from './pixel-mesh'
import { hoodHasSideOpenings, isTailoredHeadwear } from './tailored-headwear'
import { portraitMeshes } from './portrait-mesh-data'
import { faceDecal, fittedSkull, portraitSkin } from './portrait-relief'

const skulls = [
  [.38, .355, .33, .91, .90], [.373, .36, .35, .78, .86], [.32, .385, .32, .78, .96],
  [.425, .337, .345, .99, .93], [.39, .361, .34, .66, .94], [.369, .363, .35, 1.13, .84],
] as const

type Features = Appearance['features']

function hairShape(head: HeadShape, style: number, covered: boolean, crown: number) {
  if (!style) return
  const { mesh, width: w, height: h, depth: d, hair } = head
  const scalp = style === 2 ? portraitMeshes.partedScalp : portraitMeshes.scalp
  mesh.sculpt(scalp, [0, 0, -.003], [w * Math.max(1, crown), h, d * 1.105],
    [shade(hair, .66), hair, shade(hair, 1.19), shade(hair, .82)])
  if (style === 3 && !covered) {
    for (let i = 0; i < 4; i++) mesh.box(.02, h + .036 + (i % 2) * .023, -.096 + i * .056, .071, .096, .058, shade(hair, .85 + i * .1))
  }
  if (style === 4 || style === 6) {
    const upper = style === 6 ? h * .86 : h * .64
    mesh.box(.04, upper, -d * .62, .127, .121, .156, shade(hair, 1.12))
    if (style === 4) mesh.box(.064, upper - .146, -d * .64, .092, .193, .10, hair)
  }
  if (style === 5 || style === 7) {
    for (const side of [-1, 1]) {
      mesh.box(side * w * .37, .105, -d * .39, style === 5 ? .091 : .07, style === 5 ? .251 : .323, .103, hair)
      mesh.box(side * w * .433, .035, d * .12, .064, .179, .073, shade(hair, side === 1 ? 1.21 : .86))
      if (style === 7) mesh.box(side * w * .433, -.033, d * .12, .073, .029, .08, head.paint)
    }
  }
}

function facialHair(head: HeadShape, style: number, color: number) {
  const { mesh, width: w, height: h, depth: d } = head
  const z = d / 2 + .022
  if (style === 1) {
    for (let i = 0; i < 9; i++) faceDecal(head, (i % 5 - 2) * w * .125,
      h * (.28 - .069 * Math.floor(i / 5)), .019, .010, shade(color, 1.17), .003)
  }
  if (style === 2 || style >= 4) {
    for (const side of [-1, 1]) mesh.box(side * w * .142, h * .286, z - .009, w * .27, .031, .033, color)
  }
  if (style >= 3) {
    mesh.box(0, .025, z - .028, w * (style === 3 ? .28 : .55), style === 3 ? .073 : .085, .091, color)
    if (style === 4) mesh.box(0, -.022, z - .023, w * .39, .048, .081, shade(color, .85))
    if (style === 5) for (const side of [-1, 1]) {
      mesh.box(side * w * .17, -.055, z - .014, .065, .135, .062, color)
      mesh.box(side * w * .17, -.104, z - .01, .07, .018, .068, head.paint)
    }
  }
}

function face(head: HeadShape, f: Features) {
  const { mesh, anatomy, height: h, skin, paint } = head
  eyeExpression(head, f)
  const nose = [[.046, .035, .024], [.045, .061, .036], [.078, .038, .039], [.052, .034, .043], [.055, .071, .053]][f.nose]
  const bridge = faceProfile(f.presentation).bridge
  const noseHeight = anatomy === 'troll' || anatomy === 'ox' ? .472 : .418
  const y = h * noseHeight
  mesh.sculpt(portraitMeshes.nose, [0, y, head.surface.frontAt(0, y) - .001],
    [nose[0] * bridge, nose[1], nose[2] * bridge * 1.32], portraitSkin(skin))
  facePaint(head, f.markings, f.markings === 1 ? shade(skin, .53) : paint)
}

function facePaint(head: HeadShape, index: number, paint: number | ReturnType<typeof shade>) {
  const { width: w, height: h, anatomy } = head
  const lift = anatomy === 'bone' ? .008 : .004
  const mark = (x: number, y: number, width: number, height: number) => faceDecal(head, x * w, y * h, width * w, height * h, paint, lift)
  if (index === 2) {
    for (let i = 0; i < 4; i++) mark(-.31 + i * .029, .459 + i * .082, .041, .089)
  }
  if (index === 4) {
    mark(0, .755, .158, .058)
    mark(0, .807, .079, .061)
    mark(0, .704, .079, .061)
  }
  for (const side of [-1, 1]) {
    if (index === 1) for (let i = 0; i < 4; i++) mark(side * (.17 + i * .065), .386 + (i % 2) * .034, .028, .026)
    if (index === 3) for (let i = 0; i < 2; i++) mark(side * .281, .345 + i * .074, .184, .04)
    if (index === 5) {
      mark(side * .32, .374, .135, .045)
      mark(side * .32, .337, .036, .111)
      mark(side * .37, .285, .069, .045)
    }
    if (index === 6) for (let i = 0; i < 3; i++) mark(side * (.39 + i * .03), .418 + i * .12, .037, .059)
    if (index === 7) {
      mark(side * .27, .477, .258, .041)
      mark(side * .37, .527, .087, .056)
    }
  }
}

/** Shape geometry and facial art always use the same pixel mesh as the world puppet. */
export function characterHead(appearance: Appearance): HeadShape {
  const f = appearance.features
  const [w, h, d, jaw, crown] = skulls[f.head]
  const profile = faceProfile(f.presentation)
  const width = w * profile.width, height = h * profile.height, depth = d * profile.depth
  const anatomy = folk[f.folk].anatomy
  const jawRatio = jaw * profile.jaw * (anatomy === 'dwarf' ? 1.07 : 1)
  const jawWidth = width * jawRatio
  const feminine = f.presentation === 1
  const mesh = new PixelMesh()
  const skin = skinColors[f.skin][1]
  const crownRatio = crown * profile.crown
  const { template, surface } = fittedSkull([width, height, depth],
    { chin: profile.chin, jaw: jawRatio, cheek: profile.cheeks, crown: crownRatio })
  const cut = headwearCatalog[appearance.gear.head.piece - 1]?.kind
  const fitted = isTailoredHeadwear(cut)
  const coverEars = fitted && (cut !== 'storm' || !hoodHasSideOpenings(anatomy))
  const head: HeadShape = { mesh, width, height, depth, jawWidth, feminine, skin, hair: hairColors[f.hairColor][1], paint: dyes[f.paint][1],
    anatomy, coverEars, hairStyle: f.hair, traits: [.78, 1, 1.23][f.traits], surface }
  mesh.sculpt(template, [0, 0, 0], [1, 1, 1], portraitSkin(skin))
  face(head, f)
  if (anatomy !== 'spore' && !fitted) hairShape(head, f.hair, cut !== undefined, crownRatio)
  facialHair(head, f.beard, hairColors[f.beardColor][1])
  folkDetails(head)
  mouthExpression(head, f)
  return head
}
