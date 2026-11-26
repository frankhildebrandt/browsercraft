import { MathUtils } from 'three'
import { dyes, folk, hairColors, skinColors } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'
import { headwearCatalog } from '../../characters/headwear-catalog'
import { beastFur, beastProfile, beastSkull, fitFennecFringe } from './beast-profile'
import { coastalProfile, coastalSkull } from './coastal-profile'
import { compactProfile } from './compact-profile'
import { eyeExpression, mouthExpression } from './face-expression'
import { elfFace, faceProfile, humanFace } from './face-profile'
import { folkDetails } from './folk-shapes'
import type { HeadShape } from './folk-shapes'
import { folkMeshes } from './folk-mesh-data'
import { fitGraveHair, graveMarkings, graveSkin, graveSkull } from './grave-profile'
import { fitHornfolkHair, fitThornGoatee } from './hornfolk-profile'
import { fittedOxHead, oxProfile } from './ox-profile'
import { PixelMesh, shade } from './pixel-mesh'
import { hoodHasSideOpenings, isTailoredHeadwear } from './tailored-headwear'
import { fitSculptedHair, isSculptedHair } from './tailored-hair'
import { tuskProfile } from './tusk-profile'
import { portraitMeshes } from './portrait-mesh-data'
import { faceDecal, fitFacialRelief, fittedSkull, portraitSkin } from './portrait-relief'
import { stoneColors, stoneSkull } from './spore-stone-profile'

const skulls = [
  [.38, .355, .33, .91, .90], [.373, .36, .35, .78, .86], [.32, .385, .32, .78, .96],
  [.425, .337, .345, .99, .93], [.39, .361, .34, .66, .94], [.369, .363, .35, 1.13, .84],
] as const

type Features = Appearance['features']

function hairShape(head: HeadShape, style: number, crown: number) {
  if (!style) return
  const { mesh, width: w, height: h, depth: d, hair } = head
  const sweeping = style === 2 && head.anatomy === 'kobold'
  const scalp = style === 2 ? portraitMeshes.partedScalp : portraitMeshes.scalp
  mesh.sculpt(scalp, [0, 0, sweeping ? -.029 : -.003], [w * Math.max(1, crown), h, d * (sweeping ? 1.013 : 1.105)],
    [shade(hair, .66), hair, shade(hair, 1.19), shade(hair, .82)], 'hair')
  if (sweeping) fitFennecFringe(head)
  if (style === 4 || style === 6) {
    const upper = style === 6 ? h * .86 : h * .64
    mesh.box(.04, upper, -d * .62, .127, .121, .156, shade(hair, 1.12), 'hair')
    if (style === 4) mesh.box(.064, upper - .146, -d * .64, .092, .193, .10, hair, 'hair')
  }
  if (style === 5) {
    for (const side of [-1, 1]) {
      mesh.box(side * w * .37, .105, -d * .39, .091, .251, .103, hair, 'hair')
      mesh.box(side * w * .433, .035, d * .12, .064, .179, .073, shade(hair, side === 1 ? 1.21 : .86), 'hair')
    }
  }
}

function facialHair(head: HeadShape, style: number, color: number) {
  if (head.anatomy === 'satyr' && style === 3) return fitThornGoatee(head, color)
  const { mesh, width: w, height: h, depth: d } = head
  const z = d / 2 + .022
  if (style === 1) {
    for (let i = 0; i < 9; i++) faceDecal(head, (i % 5 - 2) * w * .125,
      h * (.28 - .069 * Math.floor(i / 5)), .019, .010, shade(color, 1.17), .003)
  }
  if (style === 2 || style >= 4) {
    for (const side of [-1, 1]) mesh.box(side * w * .142, h * .286, z - .009, w * .27, .031, .033, color, 'hair')
  }
  if (style >= 3) {
    mesh.box(0, .025, z - .028, w * (style === 3 ? .28 : .55), style === 3 ? .073 : .085, .091, color, 'hair')
    if (style === 4) mesh.box(0, -.022, z - .023, w * .39, .048, .081, shade(color, .85), 'hair')
    if (style === 5) for (const side of [-1, 1]) {
      mesh.box(side * w * .17, -.055, z - .014, .065, .135, .062, color, 'hair')
      mesh.box(side * w * .17, -.104, z - .01, .07, .018, .068, head.paint)
    }
  }
}

function face(head: HeadShape, f: Features) {
  const { mesh, anatomy, height: h, skin, paint, human, elf, tusked, compact, coastal } = head
  head.eyeMesh = eyeExpression(head, f)
  if (!head.muzzle) {
    const nose = [[.058, .090, .031], [.056, .112, .040], [.088, .094, .036], [.063, .082, .041], [.065, .126, .053]][f.nose]
    const bridge = faceProfile(f.presentation).bridge
    const profile = elf ?? human
    const folkNose = tusked ?? compact ?? coastal
    const grave = anatomy === 'bone'
    const y = h * (grave ? .445 - (nose[1] - .09) * .77 + (human?.noseLift ?? 0) * .33 : folkNose
      ? folkNose.noseY - (nose[1] - .09) * .75
      : .437 - (nose[1] - .09) * (elf ? .75 : 1.8) + (profile?.noseLift ?? 0))
    const stone = anatomy === 'stone'
    const size = [nose[0] * bridge * (folkNose?.nose[0] ?? 1) * (stone ? 1.19 : grave ? .94 : anatomy === 'human' ? 1.24 : 1),
      nose[1] * (profile?.noseLength ?? folkNose?.nose[1] ?? 1),
      nose[2] * bridge * (profile?.noseProjection ?? folkNose?.nose[2] ?? 1) * (stone ? 1.07 : anatomy === 'human' ? 1.18 : 1)] as const
    const template = anatomy === 'human' ? portraitMeshes.wayfarerNose : grave ? folkMeshes.graveNose : elf ? folkMeshes.elfNose
      : anatomy === 'troll' ? folkMeshes.moorNose : human || folkNose ? portraitMeshes.humanNose : portraitMeshes.nose
    const relief = fitFacialRelief(template, size, y, head.surface.frontAt)
    mesh.sculpt(relief, [0, 0, 0], [1, 1, 1], grave ? graveSkin(skin) : stone ? stoneColors(skin) : portraitSkin(skin),
      'skin', true, !!(elf || folkNose || stone || grave || anatomy === 'human'))
  }
  facePaint(head, f.markings, f.markings === 1 ? shade(skin, .53) : paint)
}

function facePaint(head: HeadShape, index: number, paint: number | ReturnType<typeof shade>) {
  const { width: w, height: h, anatomy } = head
  if (anatomy === 'bone' && graveMarkings(head, index, paint)) return
  const lift = anatomy === 'bone' ? .001 : .004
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
  const anatomy = folk[f.folk].anatomy
  const grave = anatomy === 'bone'
  const hornfolk = anatomy === 'star' || anatomy === 'satyr'
  const tusked = tuskProfile(anatomy)
  const compact = compactProfile(anatomy)
  const coastal = coastalProfile(anatomy)
  const beast = beastProfile(anatomy)
  const width = w * profile.width, height = h * profile.height * (compact?.height ?? tusked?.headHeight ?? 1)
  const depth = d * profile.depth
  const human = anatomy === 'human' || anatomy === 'spore' || anatomy === 'stone' || hornfolk || grave ? humanFace(f.head) : undefined
  const elf = anatomy === 'elf' ? elfFace(f.head) : undefined
  const ox = anatomy === 'ox' ? oxProfile(f.head) : undefined
  const jawRatio = jaw * profile.jaw * (anatomy === 'dwarf' ? 1.07 : 1)
  const fittedJaw = grave ? MathUtils.lerp(jawRatio, .902, .39)
    : anatomy === 'stone' ? MathUtils.lerp(jawRatio, 1.035, .57)
    : anatomy === 'spore' ? MathUtils.lerp(jawRatio, .92, .40)
    : beast ? MathUtils.lerp(jawRatio, 1, .49)
    : coastal || anatomy === 'gnome' ? MathUtils.lerp(jawRatio, 1, .22) : jawRatio
  const jawWidth = width * jawRatio
  const feminine = f.presentation === 1
  const mesh = new PixelMesh()
  const skin = skinColors[f.skin][1]
  const crownRatio = crown * profile.crown
  const traits = [.78, 1, 1.23][f.traits]
  const cut = headwearCatalog[appearance.gear.head.piece - 1]?.kind
  const fitted = isTailoredHeadwear(cut)
  const oxHead = ox && fittedOxHead([width, height, depth], ox, f.nose, traits)
  const { template, surface } = oxHead ?? fittedSkull([width, height, depth],
    { chin: profile.chin, jaw: fittedJaw, cheek: profile.cheeks, crown: crownRatio },
    grave ? graveSkull(traits) : hornfolk ? folkMeshes.hornfolkSkull
      : anatomy === 'spore' ? folkMeshes.sporeSkull : anatomy === 'stone' ? stoneSkull(traits, fitted, f.hair)
      : elf ? folkMeshes[elf.mesh] : human ? portraitMeshes[human.mesh]
      : tusked ? folkMeshes[tusked.skull] : compact ? folkMeshes[compact.skull]
        : coastal ? coastalSkull(coastal, f.head, f.nose, traits)
          : beast ? beastSkull(beast, f.head, f.nose, traits, fitted) : portraitMeshes.skull)
  const coverEars = fitted && (cut !== 'storm' || !hoodHasSideOpenings(anatomy))
  const head: HeadShape = { mesh, width, height, depth, jawWidth, feminine, skin, hair: hairColors[f.hairColor][1], paint: dyes[f.paint][1],
    anatomy, coverEars, tailoredCover: fitted, human, elf, ox, tusked, compact, coastal, beast, template: coastal ? template : undefined, hairStyle: f.hair, traits, surface, muzzle: oxHead?.muzzle }
  if (coastal?.reptile) head.muzzle = {
    y: height * coastal.mouthY, front: surface.frontAt(0, height * .288), width: width * .779, surface,
  }
  if (beast) head.muzzle = {
    y: height * beast.mouthY,
    front: surface.frontAt(0, height * beast.noseY) + depth * beast.noseDepth * .88,
    width: width * (beast.lynx ? .751 : .682),
    surface,
  }
  const noseSkin = shade(skin, .51).lerp(shade(0x51443e, .79), .29)
  const colors = ox ? [skin, shade(skin, 1.10), shade(skin, .94), noseSkin, shade(skin, .17), shade(noseSkin, .62),
    shade(noseSkin, 1.31), shade(skin, 1.05).lerp(shade(0x8e5d47, .90), .16)]
    : beast ? beastFur(skin, beast) : grave ? graveSkin(skin) : anatomy === 'stone' ? stoneColors(skin) : portraitSkin(skin)
  if (anatomy === 'human') {
    colors.push(shade(skin, 1.04).multiply(shade(0xffeee8, 1)), shade(skin, .92).multiply(shade(0xf8f4ff, 1)))
  }
  mesh.sculpt(template, [0, 0, 0], [1, 1, 1], colors, beast ? 'hair' : 'skin', true, !!(anatomy === 'human' || ox || beast || grave || anatomy === 'stone' || anatomy === 'spore'))
  if (isSculptedHair(f.hair)) head.hairMesh = fitSculptedHair(head, cut, crownRatio, profile.cheeks)
  else if (anatomy !== 'spore' && !fitted) {
    if (hornfolk && (f.hair === 2 || f.hair === 5)) fitHornfolkHair(head, crownRatio)
    else if (grave && f.hair === 1) fitGraveHair(head, profile.cheeks, crownRatio)
    else if (anatomy === 'human' && f.hair === 2) {
      const part = fittedSkull([width, height, depth], { chin: 1, jaw: 1, cheek: profile.cheeks, crown: crownRatio },
        portraitMeshes.wayfarerPart).template
      mesh.sculpt(part, [0, 0, 0], [1, 1, 1],
        [shade(head.hair, .72), head.hair, shade(head.hair, 1.14), shade(head.hair, .84)], 'hair', true, true)
    } else hairShape(head, f.hair, crownRatio)
  }
  folkDetails(head, f.nose)
  face(head, f)
  if (!compact?.dwarf || f.beard === 1) facialHair(head, f.beard, hairColors[f.beardColor][1])
  mouthExpression(head, f)
  return head
}
