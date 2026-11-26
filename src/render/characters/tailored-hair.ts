import { MathUtils } from 'three'
import { sculptedHairStyles } from '../../characters/catalog'
import type { HeadwearKind } from '../../characters/headwear-catalog'
import type { Anatomy, HeadShape } from './folk-shapes'
import { hairMeshes } from './hair-mesh-data'
import { PixelMesh, shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'

const shallowCaps = new Set<HeadwearKind>(['linen', 'brim'])
// Open headwear such as the reed wreath leaves the whole hairstyle visible.
const openHeadwear = new Set<HeadwearKind>(['reed'])
const crownTraits = new Set<Anatomy>(['ox', 'satyr', 'star', 'lynx', 'scale'])

export function isSculptedHair(style: number) {
  return style === sculptedHairStyles.crest || style === sculptedHairStyles.braids || style === sculptedHairStyles.twist
}

/** Fit the crown to the skull and tuck long hair into neck guards and hoods. */
export function fitSculptedHair(head: HeadShape, headwear: HeadwearKind | undefined, crown: number, cheek: number) {
  const { hairStyle, anatomy, hair, paint, width, height, depth } = head
  const cover = headwear && !openHeadwear.has(headwear) ? headwear : undefined
  if (!isSculptedHair(hairStyle) || anatomy === 'spore') return
  if (cover && !shallowCaps.has(cover)) return
  const braids = hairStyle === sculptedHairStyles.braids
  const palette = [shade(hair, .66), hair, shade(hair, 1.19), shade(hair, .86), paint, shade(paint, 1.18)]
  const mesh = new PixelMesh()
  const sculpt = (template: MeshTemplate, spread = 1, loweredCrown = false) => {
    const points = template.points.map((point, i) => {
      if (i % 3 === 0) return point * spread * MathUtils.lerp(cheek, crown, MathUtils.smoothstep(template.points[i + 1], .68, .91))
      return loweredCrown && i % 3 === 1 ? point - MathUtils.smoothstep(point, .76, 1.03) * .032 : point
    })
    mesh.sculpt({ ...template, points }, [0, 0, 0], [width, height, depth], palette, 'hair', true)
  }
  const crest = hairStyle === sculptedHairStyles.crest
  sculpt(crest ? hairMeshes.crestScalp : hairMeshes.partedScalp, 1, !!cover)
  if (braids) sculpt(hairMeshes.braids)
  else if (!cover && crest) sculpt(hairMeshes.crest, crownTraits.has(anatomy) ? .78 : 1)
  else if (!cover) sculpt(hairMeshes.twistedKnot)
  const style = mesh.mesh()
  style.name = 'Frisur'
  return style
}
