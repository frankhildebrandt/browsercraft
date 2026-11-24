import type { Mesh } from 'three'
import { sculptedHairStyles } from '../../characters/catalog'
import type { folk } from '../../characters/catalog'
import type { PixelMesh } from './pixel-mesh'
import type { HumanFace } from './face-profile'
import { shade } from './pixel-mesh'
import { folkMeshes } from './folk-mesh-data'
import { portraitMeshes } from './portrait-mesh-data'
import { faceDecal, fitFacialRelief, portraitSkin } from './portrait-relief'
import { faceSurface } from './portrait-surface'
import { sculptSporeWhorl } from './tailored-hair'

export type Anatomy = typeof folk[number]['anatomy']

export interface HeadShape {
  mesh: PixelMesh
  anatomy: Anatomy
  width: number
  height: number
  depth: number
  jawWidth: number
  feminine: boolean
  skin: number
  hair: number
  hairMesh?: Mesh
  eyeMesh?: Mesh
  hairStyle: number
  paint: number
  traits: number
  coverEars?: boolean
  human?: HumanFace
  surface: ReturnType<typeof faceSurface>
  muzzle?: { y: number; front: number; width: number; surface: ReturnType<typeof faceSurface> }
}

const bone = 0xeadcc5

function ears({ mesh, width, height, skin, traits, coverEars }: HeadShape, length: number, lift: number, broad = .09) {
  if (coverEars) return
  for (const side of [-1, 1]) {
    const x = side * (width / 2 + length * traits * .16)
    const y = height * .51
    mesh.box(x, y, .008, length * traits, broad, .086, skin)
    mesh.box(x + side * length * traits * .27, y + lift, .005, length * traits * .58, broad * .63, .064, shade(skin, 1.13))
    mesh.pixel(x, y, .052, length * traits * .43, broad * .41, shade(skin, .55))
  }
}

function cuppedEars({ mesh, width, height, depth, skin, traits, coverEars, human }: HeadShape, length: number) {
  if (coverEars) return
  for (const side of [-1, 1]) {
    mesh.sculpt(portraitMeshes.ear, [side * width * .452, height * (human ? .426 : .458), human ? -depth * .026 : .023],
      [side * length * traits, height * .285, .086], portraitSkin(skin), 'matte', true)
  }
}

function sculptedEars(head: HeadShape, elf: boolean) {
  if (head.coverEars) return
  const { mesh, width, height, depth, skin, traits } = head
  const form = elf ? folkMeshes.elfEar : folkMeshes.oxEar
  const palette = [shade(skin, .91), skin, shade(skin, 1.13), shade(skin, .81), shade(skin, .64)]
  for (const side of [-1, 1]) {
    mesh.sculpt(form, [side * width * (elf ? .40 : .437), height * (elf ? .515 : .502), depth * (elf ? .168 : .10)],
      [side * (elf ? .171 : .108) * traits, height * (elf ? .344 : .291) * traits, elf ? .110 : .125],
      palette, 'matte', true)
  }
}

function horns({ mesh, skin, width, height, traits, feminine }: HeadShape, spread: number, xPosition: number, z: number, light: number) {
  const sweep = spread * (feminine ? .76 : 1.16)
  const rise = traits * (feminine ? 1.34 : .92)
  const thickness = feminine ? .72 : 1.14
  for (const side of [-1, 1]) {
    const x = side * width * xPosition
    const y = height * .92
    mesh.box(x, y, z, .092 * thickness, .108, .099, shade(skin, .58))
    mesh.box(x + side * sweep * .22, y + .061 * rise, z, .077 * thickness, .105 * rise, .088, light)
    mesh.box(x + side * sweep * .65, y + .112 * rise, z, .073 * thickness, .103 * rise, .075, shade(light, 1.15))
    mesh.box(x + side * sweep * .92, y + .167 * rise, z + .012, .051 * thickness, .072 * rise, .055, shade(light, 1.35))
  }
}

function tusks({ mesh, height, depth, jawWidth, traits, feminine }: HeadShape, length: number, curve: number) {
  const rise = length * traits * (feminine ? .78 : 1.16)
  const width = feminine ? .034 : .050
  for (const side of [-1, 1]) {
    const x = side * jawWidth * .353
    const y = height * .2
    mesh.box(x, y, depth / 2 + .026, width, rise, .067, bone)
    mesh.box(x + side * curve, y + rise * .48, depth / 2 + .045, width * .62, rise * .65, .045, 0xffedc6)
  }
}

function oxHorns({ mesh, skin, width, height, depth, traits, feminine }: HeadShape) {
  const root = shade(skin, .61).lerp(shade(0x89755f, .84), .41)
  const colors = [root, 0xb19776, 0xbda385, 0xd7bf98]
  const spread = (feminine ? .153 : .209) * (.82 + traits * .18)
  const rise = (feminine ? .204 : .197) * traits
  for (const side of [-1, 1]) {
    mesh.sculpt(folkMeshes.oxHorn, [side * width * .372, height * .821, -depth * .151],
      [side * spread, rise, feminine ? .088 : .109], colors, 'matte', true)
  }
}

function snout(head: HeadShape, breadth: number, length: number, nose: number) {
  const { mesh, width, height, skin, traits } = head
  const [span, projection, lift] = [[.93, .92, 0], [.98, 1, .006], [1.05, 1.02, 0],
    [.97, .93, .018], [1, 1.08, -.01]][nose]
  const w = width * breadth * (head.feminine ? .93 : 1.05) * span
  if (head.anatomy === 'ox') {
    // At the lower jaw the patch extends off the frontal silhouette. Seat its
    // outside vertices below the skin rather than at the facial-decal baseline.
    const cheek = (x: number, y: number) => head.surface.frontAt(x, y, -head.depth * .09)
    const template = fitFacialRelief(folkMeshes.oxMuzzle, [w, height * .438, length * traits * projection],
      height * (.258 + lift), cheek, -.0024)
    const front = Math.max(...template.points.filter((_, index) => index % 3 === 2))
    const noseSkin = shade(skin, .65).lerp(shade(0x6d5e52, .70), .15)
    const colors = [skin, shade(skin, 1.035), shade(skin, .865), noseSkin,
      shade(skin, .24), shade(noseSkin, .67)]
    mesh.sculpt(template, [0, 0, 0], [1, 1, 1], colors, 'matte', true, true)
    head.muzzle = { front, width: w, y: height * (.139 + lift), surface: faceSurface(template, front) }
    return
  }
  const y = height * (.24 + lift)
  const d = length * traits * projection
  const template = fitFacialRelief(portraitMeshes.muzzle, [w, height * .43, d], y, head.surface.frontAt, -.004)
  const front = head.surface.frontAt(0, y) + d
  mesh.sculpt(template, [0, 0, 0], [1, 1, 1], portraitSkin(shade(skin, 1.13)), 'matte', true)
  head.muzzle = { front, width: w, y: height * .175, surface: faceSurface(template, front) }
}

const detail: Record<Anatomy, (head: HeadShape, nose: number) => void> = {
  human: head => cuppedEars(head, .087),
  tusk: head => { ears(head, .071, .013); tusks(head, .076, .009) },
  gnome: head => cuppedEars(head, .145),
  dwarf: head => cuppedEars(head, .097),
  elf: head => sculptedEars(head, true),
  ox: (head, nose) => { sculptedEars(head, false); oxHorns(head); snout(head, .79, .132, nose) },
  bone: (head, nose) => {
    const { width, height, skin } = head
    for (const side of [-1, 1]) {
      faceDecal(head, side * width * .22, height * .58, width * .34, height * .27, shade(skin, .19), .004)
      faceDecal(head, side * width * .31, height * .39, width * .13, height * .07, shade(skin, .42), .004)
    }
    faceDecal(head, 0, height * .35, [.031, .029, .041, .034, .031][nose],
      [.028, .037, .036, .025, .045][nose], shade(skin, .24), .004)
  },
  star: head => {
    horns(head, .062, .32, head.depth * .26, shade(head.skin, .52).getHex())
    for (const side of [-1, 1]) head.mesh.box(side * .063, -.021, head.depth * .35, .043, .107 * head.traits, .055, shade(head.skin, .73))
  },
  troll: (head, nose) => { ears(head, .151, .019, .069); tusks(head, .114, .022); snout(head, .31, .096, nose) },
  kobold: (head, nose) => { ears(head, .104, .049, .121); snout(head, .52, .133, nose) },
  satyr: head => { ears(head, .091, -.018); horns(head, .103, .43, -.084, 0x795748) },
  reef: head => {
    ears(head, .147, .026, .13)
    const { width, height, skin } = head
    for (const side of [-1, 1]) for (let line = 0; line < 3; line++) {
      faceDecal(head, side * width * .37, height * (.24 + line * .068), width * .14, .009, shade(skin, .42), .003)
    }
  },
  scale: (head, nose) => {
    snout(head, .84, .14, nose)
    for (let i = 0; i < 4; i++) head.mesh.box(0, head.height - i * .07, -head.depth * .53,
      .077 - i * .012, .085, .103 * head.traits, shade(head.skin, .45 + i * .13))
  },
  spore: head => {
    const { mesh, width, height, depth, hair, hairStyle, paint, traits, feminine } = head
    if (hairStyle === sculptedHairStyles.twist) return sculptSporeWhorl(head)
    const [widthScale, crown] = [[.89, .036], [.97, .042], [1, .064], [.91, .095],
      [1.04, .053], [1.17, .044], [.93, .081], [1.1, .061]][hairStyle]
    const cap = width * (1 + .27 * traits) * widthScale * (feminine ? 1.03 : 1.16)
    const rise = crown * (feminine ? 1.39 : .86)
    const brimY = height * 1.025
    const crownY = brimY + .034 + rise * .42
    mesh.box(0, brimY, -.013, cap, .076, depth * 1.22, hair)
    mesh.box(0, crownY, -.023, cap * .75, rise, depth * 1.03, shade(hair, 1.17))
    for (const side of [-1, 1]) {
      mesh.pixel(side * cap * .29, brimY + side * .014, depth * .61 - .012, .047, .022, paint)
      mesh.pixel(side * cap * .19, crownY + side * rise * .18, depth * .515 - .022, .043, .021, paint)
    }
  },
  stone: ({ mesh, width, height, depth, skin, traits }) => {
    for (const side of [-1, 1]) {
      mesh.box(side * width * .46, height * .69, -.012, .116 * traits, .152, depth * .88, shade(skin, .7))
      mesh.box(side * width * .46, height * .74, depth * .397, .099 * traits, .063, .048, shade(skin, 1.35))
    }
  },
  lynx: ({ mesh, width, height, skin, hair, traits }) => {
    for (const side of [-1, 1]) {
      mesh.sculpt(portraitMeshes.lynxEar, [side * width * .34, height * .91, .023], [side * .107, .198 * traits, .137],
        [shade(skin, .65), skin, shade(skin, 1.85), hair])
    }
  },
}

export function folkDetails(head: HeadShape, nose: number) { detail[head.anatomy](head, nose) }
