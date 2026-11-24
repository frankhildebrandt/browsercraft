import { MathUtils } from 'three'
import type { Mesh } from 'three'
import type { folk } from '../../characters/catalog'
import type { MeshTemplate, PixelMesh } from './pixel-mesh'
import type { ElfFace, HumanFace } from './face-profile'
import { beastDetails } from './beast-profile'
import type { BeastProfile } from './beast-profile'
import { coastalDetails } from './coastal-profile'
import type { CoastalProfile } from './coastal-profile'
import type { CompactProfile } from './compact-profile'
import type { OxProfile } from './ox-profile'
import type { TuskProfile } from './tusk-profile'
import { shade } from './pixel-mesh'
import { folkMeshes } from './folk-mesh-data'
import { portraitMeshes } from './portrait-mesh-data'
import { portraitSkin } from './portrait-relief'
import { graveEars } from './grave-profile'
import { faceSurface } from './portrait-surface'
import { hornfolkDetails } from './hornfolk-profile'
import { shapedEars, sporeDetails } from './spore-stone-profile'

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
  gillMesh?: Mesh
  hairStyle: number
  paint: number
  traits: number
  coverEars?: boolean
  tailoredCover?: boolean
  human?: HumanFace
  elf?: ElfFace
  ox?: OxProfile
  tusked?: TuskProfile
  compact?: CompactProfile
  coastal?: CoastalProfile
  beast?: BeastProfile
  template?: MeshTemplate
  surface: ReturnType<typeof faceSurface>
  muzzle?: { y: number; front: number; width: number; surface: ReturnType<typeof faceSurface> }
}

function wayfarerEars({ mesh, width, height, depth, skin, traits, coverEars }: HeadShape) {
  if (coverEars) return
  for (const side of [-1, 1]) {
    mesh.sculpt(portraitMeshes.wayfarerEar, [side * width * .452, height * .426, -depth * .026],
      [side * .087 * traits, height * .285, .086], portraitSkin(skin), 'matte', true)
  }
}

function sculptedEars(head: HeadShape) {
  if (head.coverEars) return
  const { mesh, width, height, depth, skin, traits } = head
  const broad = head.ox?.broad
  const form = broad ? folkMeshes.oxBroadEar : folkMeshes.oxEar
  const inner = shade(skin, .75).lerp(shade(0xa65e50, .83), .26)
  const palette = [shade(skin, .91), skin, shade(skin, 1.09), inner, shade(inner, .72)]
  for (const side of [-1, 1]) {
    mesh.sculpt(form, [side * width * (broad ? .445 : .429), height * (broad ? .522 : .693), depth * (broad ? -.08 : -.107)],
      [side * (broad ? .145 : .129) * traits, height * (broad ? .415 : .325) * traits, broad ? .157 : .132],
      palette, 'matte', true, true)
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

function oxHorns({ mesh, skin, width, height, depth, traits, feminine, ox, tailoredCover }: HeadShape) {
  const broad = ox!.broad
  const root = shade(skin, .64).lerp(shade(0x89755f, .84), .44)
  const base = root.clone().lerp(shade(broad ? 0x8d7862 : 0xb19776, .95), broad ? .52 : .73)
  const colors = [root, base, broad ? 0x786d61 : 0xbda385, broad ? 0x514a44 : 0x9a8a75,
    base.clone().lerp(root, .34)]
  const source = broad ? folkMeshes.oxBroadHorn : folkMeshes.oxHorn
  const spread = (feminine ? .90 : 1) * (.62 + traits * .38)
  const points = source.points.map((value, index) => {
    const axis = index % 3
    const extent = MathUtils.smoothstep(source.points[index - axis], broad ? .235 : .312, .79)
    if (axis === 0) return value * (1 + (spread - 1) * extent)
    const rise = Math.max(0, value - .873)
    if (axis === 1) return value + rise * extent * (traits - 1) * .79
    if (broad && tailoredCover) {
      const lateral = MathUtils.smoothstep(source.points[index - axis], .39, .60)
      // The forward bosses sit under the cap. The exposed hook leaves through
      // the same temple opening as the narrow profile.
      return MathUtils.lerp(Math.min(value - .045, .18), value, lateral)
    }
    return value
  })
  const horn = { ...source, points }
  for (const side of [-1, 1]) {
    mesh.sculpt(horn, [0, 0, 0], [side * width, height, depth], colors, 'matte', true, true)
  }
}

const detail: Record<Anatomy, (head: HeadShape, nose: number) => void> = {
  human: wayfarerEars,
  tusk: tuskedEars,
  gnome: compactEars,
  dwarf: compactEars,
  elf: elfEars,
  ox: head => { sculptedEars(head); oxHorns(head) },
  bone: graveEars,
  star: hornfolkDetails,
  troll: tuskedEars,
  kobold: beastDetails,
  satyr: hornfolkDetails,
  reef: coastalDetails,
  scale: coastalDetails,
  spore: sporeDetails,
  stone: shapedEars,
  lynx: beastDetails,
}

export function folkDetails(head: HeadShape, nose: number) { detail[head.anatomy](head, nose) }
