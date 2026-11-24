import { MathUtils } from 'three'
import { ArmorFit } from './armor-fit'
import type { HeadwearKind } from '../../characters/headwear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Anatomy, HeadShape } from './folk-shapes'
import { headwearMeshes, raisedVisorAngle } from './headwear-mesh-data'
import { shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'

const tallTraits = new Set<Anatomy>(['ox', 'satyr', 'star', 'lynx'])
const sideEars = new Set<Anatomy>(['elf', 'gnome', 'troll', 'kobold', 'reef'])
export const hoodHasSideOpenings = (anatomy: Anatomy) => sideEars.has(anatomy)

export function isTailoredHeadwear(kind: HeadwearKind | undefined) {
  return kind === 'storm' || kind === 'visor' || kind === 'visorOpen'
}

/** Fit cloth and plate around the head while leaving the eye line at its rig height. */
export function fitTailoredHeadwear(head: HeadShape, gear: Gear, kind: HeadwearKind) {
  if (!isTailoredHeadwear(kind)) return false
  const { mesh, width, height, depth, anatomy } = head
  const horned = tallTraits.has(anatomy)
  const cloth = kind === 'storm'
  const capWidth = anatomy === 'spore' ? 1.33 : anatomy === 'stone' ? 1.11 : 1
  const fit = new ArmorFit(mesh, gear, [0, 0, 0], [width * capWidth, height, depth], { finish: cloth ? 'matte' : 'metal' })
  const palette = [shade(fit.primary, .49), fit.primary, shade(fit.primary, 1.22), fit.secondary, fit.trim]
  if (cloth) {
    const hood = horned ? headwearMeshes.hoodHorns : hoodHasSideOpenings(anatomy) ? headwearMeshes.hoodEars : headwearMeshes.hood
    fit.sculpt(hood, palette, true)
    fit.sculpt(headwearMeshes.neckWrap, palette)
    fit.inlay([0, .910, .246, .056], .632)
  } else {
    fit.sculpt(horned ? headwearMeshes.crownHorns : headwearMeshes.crown, palette)
    fit.sculpt(headwearMeshes.fittings, palette)
    const muzzleDepth = head.muzzle ? (head.muzzle.front + .027) / depth : 0
    const muzzleHalfWidth = head.muzzle ? head.muzzle.width / (width * capWidth * 2) : 0
    const eyeDrop = head.human ? head.human.eyeY - .579 : 0
    const raised = kind === 'visorOpen'
    fit.sculpt(fittedVisor(raised, muzzleDepth, muzzleHalfWidth, eyeDrop), palette)
    if (raised) fit.inlay([0, .747, .244, .069], .628)
    else {
      // A shut visor shadows the brow badge. Keep the selected motif on its exposed lower plate.
      const z = Math.max(.916, muzzleDepth + .006)
      fit.inlay([0, .361 + eyeDrop, .138, .077], z)
    }
  }
  return true
}

function fittedVisor(raised: boolean, muzzleDepth: number, muzzleHalfWidth: number, eyeDrop: number): MeshTemplate {
  const closed = headwearMeshes.visor
  const position = raised ? headwearMeshes.raisedVisor : closed
  if (!muzzleDepth && !eyeDrop) return position
  // Fit the face plate in its closed pose, leaving the temple pins in place.
  const sin = Math.sin(raisedVisorAngle), cos = Math.cos(raisedVisorAngle)
  const points = position.points.map((value, index) => {
    const axis = index % 3
    if (axis === 0) return value
    const x = closed.points[index - axis]
    const y = closed.points[index + 1 - axis]
    const z = closed.points[index + 2 - axis]
    const coverage = 1 - MathUtils.smoothstep(Math.abs(x), muzzleHalfWidth + .022, .54)
    const front = MathUtils.smoothstep(z, .18, .50)
    const extension = muzzleDepth ? Math.max(0, muzzleDepth - z) * coverage * front : 0
    const drop = eyeDrop ? (eyeDrop - .058 * (1 - MathUtils.smoothstep(y, .025, .254))) * front : 0
    if (!raised) return value + (axis === 1 ? drop : extension)
    return value + (axis === 1 ? drop * cos + extension * sin : extension * cos - drop * sin)
  })
  return { points, triangles: position.triangles }
}
