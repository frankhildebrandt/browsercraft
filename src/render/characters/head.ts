import { dyes, folk, hairColors, skinColors } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'
import { eyeExpression, mouthExpression } from './face-expression'
import { faceProfile } from './face-profile'
import { folkDetails } from './folk-shapes'
import type { HeadShape } from './folk-shapes'
import { PixelMesh, shade } from './pixel-mesh'

const skulls = [
  [.38, .355, .33, .91, .90], [.373, .36, .35, .78, .86], [.32, .385, .32, .78, .96],
  [.425, .337, .345, .99, .93], [.39, .361, .34, .66, .94], [.369, .363, .35, 1.13, .84],
] as const

type Features = Appearance['features']

function hairShape(head: HeadShape, style: number, covered: boolean) {
  if (!style) return
  const { mesh, width: w, height: h, depth: d, hair } = head
  mesh.box(0, h * .92, -.02, w * 1.018, .064, d * 1.035, hair)
  mesh.box(0, h * .65, -d * .42, w * .94, h * .5, .112, shade(hair, .75))
  const front = d * .49
  if (style === 2) {
    mesh.box(-w * .17, h * .86, front, w * .52, .068, .052, hair)
    mesh.box(w * .30, h * .795, front, w * .21, .065, .049, shade(hair, .86))
  } else {
    mesh.box(0, h * .895, front, w * .86, style === 1 ? .032 : .055, .044, shade(hair, 1.15))
  }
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
    for (let i = 0; i < 9; i++) mesh.pixel((i % 5 - 2) * w * .125, h * (.28 - .069 * Math.floor(i / 5)), z, .021, .013, shade(color, 1.17))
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
  const { mesh, anatomy, width: w, height: h, depth: d, skin, paint } = head
  const front = d / 2 + .001
  eyeExpression(head, f)
  const nose = [[.046, .035, .024], [.045, .061, .036], [.078, .038, .039], [.052, .034, .043], [.055, .071, .053]][f.nose]
  const bridge = faceProfile(f.presentation).bridge
  const noseHeight = anatomy === 'troll' || anatomy === 'ox' ? .472 : .418
  mesh.box(0, h * noseHeight, front, nose[0] * bridge, nose[1], nose[2] * bridge, shade(skin, 1.19))
  mesh.pixel(0, h * noseHeight - nose[1] * .39, front + nose[2] * bridge / 2 + .001, nose[0] * bridge * .61, .012, shade(skin, .65))
  facePaint(mesh, f.markings, w, h, front + (anatomy === 'bone' ? .024 : .016), f.markings === 1 ? shade(skin, .53) : paint)
}

function facePaint(mesh: PixelMesh, index: number, w: number, h: number, z: number, paint: number | ReturnType<typeof shade>) {
  const mark = (x: number, y: number, width: number, height: number) => mesh.pixel(x * w, y * h, z, width * w, height * h, paint)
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
export function characterHead(appearance: Appearance) {
  const f = appearance.features
  const [w, h, d, jaw, crown] = skulls[f.head]
  const profile = faceProfile(f.presentation)
  const width = w * profile.width, height = h * profile.height, depth = d * profile.depth
  const jawWidth = width * jaw * profile.jaw
  const feminine = f.presentation === 1
  const mesh = new PixelMesh()
  const skin = skinColors[f.skin][1]
  const head = { mesh, width, height, depth, jawWidth, feminine, skin, hair: hairColors[f.hairColor][1], paint: dyes[f.paint][1],
    anatomy: folk[f.folk].anatomy, hairStyle: f.hair, traits: [.78, 1, 1.23][f.traits] } satisfies HeadShape
  mesh.box(0, height * .067, -.003, jawWidth * profile.chin, height * .174, depth, shade(skin, .90))
  mesh.box(0, height * .222, 0, jawWidth, height * .236, depth, shade(skin, .94))
  mesh.box(0, height * .522, 0, width * profile.cheeks, height * .386, depth, skin)
  mesh.box(0, height * .825, -.013, width * crown * profile.crown, height * .253, depth + .025, shade(skin, 1.04))
  for (const side of [-1, 1]) {
    mesh.box(side * width * .358, height * .422, depth * .474, width * .20, height * (feminine ? .131 : .102), .038,
      shade(skin, feminine ? 1.12 : 1.04))
    mesh.box(side * width * .27, height * .709, depth * .435, width * .375, height * .088 * profile.brow, depth * .16,
      shade(skin, feminine ? .98 : .91))
  }
  face(head, f)
  if (head.anatomy !== 'spore') hairShape(head, f.hair, Boolean(appearance.gear.head.piece))
  facialHair(head, f.beard, hairColors[f.beardColor][1])
  folkDetails(head)
  mouthExpression(head, f)
  return head
}
