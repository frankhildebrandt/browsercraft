import type { Mesh } from 'three'
import { sculptedHairStyles } from '../../characters/catalog'
import type { folk } from '../../characters/catalog'
import type { PixelMesh } from './pixel-mesh'
import { shade } from './pixel-mesh'
import { portraitMeshes } from './portrait-mesh-data'
import { faceDecal } from './portrait-relief'
import type { faceSurface } from './portrait-surface'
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
  surface: ReturnType<typeof faceSurface>
  muzzle?: { y: number; front: number; width: number }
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

function snout(head: HeadShape, breadth: number, length: number, muzzle = false) {
  const { mesh, width, height, skin, traits } = head
  const w = width * breadth * (head.feminine ? .93 : 1.05)
  const y = height * .24
  const z = head.surface.frontAt(0, y) - .012 + length * traits / 2
  mesh.box(0, y, z, w, height * .31, length * traits, shade(skin, 1.24))
  const nose = shade(skin, .42)
  const front = z + length * traits / 2 + .001
  head.muzzle = { front, width: w, y: height * .162 }
  if (muzzle) {
    for (const side of [-1, 1]) mesh.pixel(side * w * .26, y + .01, front, w * .15, .023, nose)
  } else mesh.box(0, y + .024, front, w * .44, .043, .039, nose)
}

const detail: Record<Anatomy, (head: HeadShape) => void> = {
  human: head => ears(head, .052, .006),
  tusk: head => { ears(head, .071, .013); tusks(head, .076, .009) },
  gnome: head => ears(head, .111, .018, .107),
  dwarf: head => ears(head, .062, .006),
  elf: head => ears(head, .138, .047, .074),
  ox: head => { ears(head, .114, -.022); horns(head, .15, .49, -.026, 0xb19776); snout(head, .79, .143, true) },
  bone: head => {
    const { width, height, skin } = head
    for (const side of [-1, 1]) {
      faceDecal(head, side * width * .22, height * .58, width * .34, height * .27, shade(skin, .19), .004)
      faceDecal(head, side * width * .31, height * .39, width * .13, height * .07, shade(skin, .42), .004)
    }
    faceDecal(head, 0, height * .35, .031, .035, shade(skin, .24), .004)
  },
  star: head => {
    horns(head, .062, .32, head.depth * .26, shade(head.skin, .52).getHex())
    for (const side of [-1, 1]) head.mesh.box(side * .063, -.021, head.depth * .35, .043, .107 * head.traits, .055, shade(head.skin, .73))
  },
  troll: head => { ears(head, .151, .019, .069); tusks(head, .114, .022); snout(head, .31, .096, true) },
  kobold: head => { ears(head, .104, .049, .121); snout(head, .52, .133) },
  satyr: head => { ears(head, .091, -.018); horns(head, .103, .43, -.084, 0x795748) },
  reef: head => {
    ears(head, .147, .026, .13)
    const { width, height, skin } = head
    for (const side of [-1, 1]) for (let line = 0; line < 3; line++) {
      faceDecal(head, side * width * .37, height * (.24 + line * .068), width * .14, .009, shade(skin, .42), .003)
    }
  },
  scale: head => {
    snout(head, .84, .14, true)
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

export function folkDetails(head: HeadShape) { detail[head.anatomy](head) }
