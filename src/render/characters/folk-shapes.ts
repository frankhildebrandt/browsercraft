import type { Mesh } from 'three'
import { sculptedHairStyles } from '../../characters/catalog'
import type { folk } from '../../characters/catalog'
import type { PixelMesh } from './pixel-mesh'
import type { ElfFace, HumanFace } from './face-profile'
import type { CompactProfile } from './compact-profile'
import type { OxProfile } from './ox-profile'
import type { TuskProfile } from './tusk-profile'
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
  elf?: ElfFace
  ox?: OxProfile
  tusked?: TuskProfile
  compact?: CompactProfile
  surface: ReturnType<typeof faceSurface>
  muzzle?: { y: number; front: number; width: number; surface: ReturnType<typeof faceSurface> }
}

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

function sculptedEars(head: HeadShape) {
  if (head.coverEars) return
  const { mesh, width, height, depth, skin, traits } = head
  const broad = head.ox?.broad
  const form = broad ? folkMeshes.oxBroadEar : folkMeshes.oxEar
  const palette = [shade(skin, .91), skin, shade(skin, 1.13), shade(skin, .81), shade(skin, .64)]
  for (const side of [-1, 1]) {
    mesh.sculpt(form, [side * width * .443, height * (broad ? .568 : .674), depth * (broad ? -.132 : -.147)],
      [side * (broad ? .146 : .126) * traits, height * (broad ? .349 : .287) * traits, .124],
      palette, 'matte', true)
  }
}

function elfEars({ mesh, width, height, depth, skin, traits, elf, coverEars }: HeadShape) {
  if (!elf || coverEars) return
  const palette = [shade(skin, .94), skin, shade(skin, 1.06), shade(skin, .87), shade(skin, .69)]
  for (const side of [-1, 1]) {
    mesh.sculpt(folkMeshes.elfEar, [side * width * .414, height * elf.earY, depth * elf.earZ],
      [side * .171 * traits, height * .344 * traits, .110], palette, 'matte', true, true)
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

function tuskedEars({ mesh, width, height, depth, skin, traits, tusked, coverEars }: HeadShape) {
  if (!tusked || coverEars) return
  const palette = [shade(skin, .93), skin, shade(skin, 1.08), shade(skin, .86), shade(skin, .66)]
  const [span, rise, cup] = tusked.earSize
  for (const side of [-1, 1]) {
    mesh.sculpt(folkMeshes[tusked.ear], [side * width * .431, height * tusked.earY, depth * .10],
      [side * span * traits, height * rise * traits, cup], palette, 'matte', true, true)
  }
}

function compactEars({ mesh, width, height, depth, skin, traits, compact, coverEars }: HeadShape) {
  if (!compact || coverEars) return
  const palette = [shade(skin, .94), skin, shade(skin, 1.07), shade(skin, .84), shade(skin, .66)]
  const [span, rise, cup] = compact.earSize
  for (const side of [-1, 1]) {
    mesh.sculpt(folkMeshes[compact.ear], [side * width * .421, height * compact.earY, depth * compact.earZ],
      [side * span * traits, height * rise * (.59 + .41 * traits), cup], palette, 'matte', true, true)
  }
}

function oxHorns({ mesh, skin, width, height, depth, traits, feminine, ox }: HeadShape) {
  const root = shade(skin, .61).lerp(shade(0x89755f, .84), .41)
  const colors = [root, 0xb19776, 0xbda385, 0xd7bf98]
  const broad = ox!.broad
  const spread = (broad ? .242 : .180) * (feminine ? .88 : 1) * (.82 + traits * .18)
  const rise = (broad ? .211 : .199) * traits
  for (const side of [-1, 1]) {
    mesh.sculpt(broad ? folkMeshes.oxBroadHorn : folkMeshes.oxHorn,
      [side * width * (broad ? .339 : .363), height * (broad ? .842 : .867), depth * (broad ? -.03 : -.134)],
      [side * spread, rise, broad ? .164 : feminine ? .088 : .109], colors, 'matte', true, true)
  }
}

function snout(head: HeadShape, breadth: number, length: number, nose: number) {
  const { mesh, width, height, skin, traits } = head
  const [span, projection, lift] = [[.93, .92, 0], [.98, 1, .006], [1.05, 1.02, 0],
    [.97, .93, .018], [1, 1.08, -.01]][nose]
  const w = width * breadth * (head.feminine ? .93 : 1.05) * span
  const y = height * (.24 + lift)
  const d = length * traits * projection
  const template = fitFacialRelief(portraitMeshes.muzzle, [w, height * .43, d], y, head.surface.frontAt, -.004)
  const front = head.surface.frontAt(0, y) + d
  mesh.sculpt(template, [0, 0, 0], [1, 1, 1], portraitSkin(shade(skin, 1.13)), 'matte', true)
  head.muzzle = { front, width: w, y: height * .175, surface: faceSurface(template, front) }
}

const detail: Record<Anatomy, (head: HeadShape, nose: number) => void> = {
  human: head => cuppedEars(head, .087),
  tusk: tuskedEars,
  gnome: compactEars,
  dwarf: compactEars,
  elf: elfEars,
  ox: head => { sculptedEars(head); oxHorns(head) },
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
  troll: tuskedEars,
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
