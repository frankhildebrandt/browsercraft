import { MathUtils } from 'three'
import { ArmorFit } from './armor-fit'
import type { HeadwearKind } from '../../characters/headwear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Anatomy, HeadShape } from './folk-shapes'
import { headwearMeshes, raisedVisorAngle, visorHinge } from './headwear-mesh-data'
import { shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'

/** Only anatomical landmarks and dimensions are needed to dress either head renderer. */
export type HeadwearFit = Pick<HeadShape, 'mesh' | 'width' | 'height' | 'depth' | 'anatomy' | 'ox'>
  & { fittedOpenings?: boolean; muzzle?: Pick<NonNullable<HeadShape['muzzle']>, 'width' | 'front'> }
  & { [K in 'human' | 'elf' | 'tusked' | 'compact' | 'coastal' | 'beast']?: { eyeY: number } }

const tallTraits = new Set<Anatomy>(['ox', 'satyr', 'star', 'lynx'])
const sideEars = new Set<Anatomy>(['elf', 'gnome', 'troll', 'kobold', 'reef', 'spore'])
export const hoodHasSideOpenings = (anatomy: Anatomy) => sideEars.has(anatomy)

export function isTailoredHeadwear(kind: HeadwearKind | undefined) {
  return kind === 'storm' || kind === 'visor' || kind === 'visorOpen'
}

/** Fit cloth and plate around the head while leaving the eye line at its rig height. */
export function fitTailoredHeadwear(head: HeadwearFit, gear: Gear, kind: HeadwearKind) {
  if (!isTailoredHeadwear(kind)) return false
  const { mesh, width, height, depth, anatomy, ox } = head
  const horned = tallTraits.has(anatomy)
  const cloth = kind === 'storm'
  const capWidth = anatomy === 'spore' ? 1.33 : anatomy === 'stone' ? 1.11 : 1
  const jawRoom = anatomy === 'tusk' || anatomy === 'scale' || anatomy === 'lynx' ? .13
    : anatomy === 'stone' ? .16 : anatomy === 'dwarf' ? .10 : 0
  const fit = new ArmorFit(mesh, gear, [0, 0, 0], [width * capWidth, height, depth], { finish: cloth ? 'matte' : 'metal' })
  const palette = [shade(fit.primary, .49), fit.primary, shade(fit.primary, 1.22), fit.secondary, fit.trim]
  if (cloth) {
    const hood = head.fittedOpenings ? headwearMeshes.hood : ox?.broad ? headwearMeshes.hoodBuffalo
      : horned ? headwearMeshes.hoodHorns : hoodHasSideOpenings(anatomy) ? headwearMeshes.hoodEars : headwearMeshes.hood
    fit.sculpt(ox ? widenOxHood(hood) : jawRoom ? widenJaw(hood, jawRoom) : hood, palette, true)
    fit.sculpt(headwearMeshes.neckWrap, palette)
    fit.inlay([0, .910, .246, .056], .632)
  } else {
    const crown = head.fittedOpenings ? headwearMeshes.crown : ox?.broad ? headwearMeshes.crownBuffalo
      : horned || anatomy === 'kobold' ? headwearMeshes.crownHorns : headwearMeshes.crown
    fit.sculpt(ox ? clearOxBrow(crown, ox.broad) : crown, palette)
    const fittings = headwearMeshes.fittings
    fit.sculpt(ox ? fitOxCheekGuards(fittings) : jawRoom ? widenJaw(fittings, jawRoom) : fittings, palette)
    const muzzleDepth = head.muzzle ? (head.muzzle.front + .027) / depth : 0
    const muzzleHalfWidth = head.muzzle ? head.muzzle.width / (width * capWidth * 2) : 0
    const uprightEye = head.human ?? head.elf ?? head.tusked ?? head.compact ?? head.coastal ?? head.beast
    const sightClearance = head.coastal || head.beast ? .046 : anatomy === 'human' ? .032 : 0
    const eyeDrop = uprightEye ? uprightEye.eyeY - .579 - sightClearance : 0
    const raised = kind === 'visorOpen'
    const raiseBias = ox ? .29 : head.coastal || head.beast ? .23
      : head.elf || head.tusked || head.compact || anatomy === 'spore' || anatomy === 'stone'
        || anatomy === 'star' || anatomy === 'satyr' ? .30 : 0
    const visor = fittedVisor(raised, muzzleDepth, muzzleHalfWidth, eyeDrop, !!ox, raiseBias, !!head.beast)
    const clearVisor = raised && (anatomy === 'star' || anatomy === 'satyr' || ox?.broad)
      ? clearRaisedHornVisor(visor, anatomy === 'star' || !!ox?.broad) : visor
    fit.sculpt(!raised && jawRoom ? widenJaw(clearVisor, jawRoom) : clearVisor, palette)
    if (raised) fit.inlay([0, .747, .244, .069], .628)
    else {
      // A shut visor shadows the brow badge. Keep the selected motif on its exposed lower plate.
      const z = Math.max(.916, muzzleDepth + .006)
      fit.inlay([0, .361 + eyeDrop, .138, .077], z)
    }
  }
  return true
}

function clearRaisedHornVisor(template: MeshTemplate, foreheadHorns: boolean): MeshTemplate {
  const points = template.points.map((value, index) => {
    const axis = index % 3
    const lift = MathUtils.smoothstep(template.points[index - axis + 1], .83, 1.19)
    // The upper edge passes in front of the horn roots while the hinge stays fixed.
    if (axis === 0) return value * (1 - (foreheadHorns ? .18 : .09) * lift)
    if (axis === 2) return value + (foreheadHorns ? .306 : .137) * lift
    return value
  })
  return { ...template, points }
}

function widenJaw(template: MeshTemplate, room: number): MeshTemplate {
  const points = template.points.map((value, index) => index % 3 === 0
    ? value * (1 + room * (1 - MathUtils.smoothstep(template.points[index + 1], .10, .50))) : value)
  return { points, triangles: template.triangles }
}

function widenOxHood(hood: MeshTemplate): MeshTemplate {
  const points = hood.points.map((value, index) => {
    if (index % 3 !== 0) return value
    const y = hood.points[index + 1], z = hood.points[index + 2]
    const eyeClearance = Math.max(0, 1 - Math.abs(y - .649) / .265)
    const jawClearance = (1 - MathUtils.smoothstep(y, .19, .45)) * MathUtils.smoothstep(z, .06, .43)
    return value * (1 + .21 * eyeClearance * MathUtils.smoothstep(z, .1, .54) + .13 * jawClearance)
  })
  return { points, triangles: hood.triangles }
}

function fitOxCheekGuards(guards: MeshTemplate): MeshTemplate {
  const points = guards.points.map((value, index) => {
    const axis = index % 3
    if (axis === 1) return value
    const x = Math.abs(guards.points[index - axis])
    const y = guards.points[index + 1 - axis], z = guards.points[index + 2 - axis]
    const clearance = MathUtils.smoothstep(y, .43, .63) * MathUtils.smoothstep(z, .19, .37)
      * (1 - MathUtils.smoothstep(x, .43, .54))
    return axis === 0 ? value * (1 + .13 * clearance) : value - .061 * clearance
  })
  return { points, triangles: guards.triangles }
}

function clearOxBrow(crown: MeshTemplate, buffalo: boolean): MeshTemplate {
  const points = crown.points.map((value, index) => {
    if (index % 3 !== 1) return value
    const front = MathUtils.smoothstep(crown.points[index + 1], .25, .50)
    const rim = 1 - MathUtils.smoothstep(value, .73, .85)
    return value + (buffalo ? .028 : .062) * front * rim
  })
  return { ...crown, points }
}

function fittedVisor(raised: boolean, muzzleDepth: number, muzzleHalfWidth: number, eyeDrop: number,
  ox: boolean, raiseBias: number, beast: boolean): MeshTemplate {
  const closed = headwearMeshes.visor
  const position = raised ? headwearMeshes.raisedVisor : closed
  if (!muzzleDepth && !eyeDrop) return position
  // Fit the face plate in its closed pose, leaving the temple pins in place.
  const extraRaise = raised ? raiseBias : 0
  const sin = Math.sin(raisedVisorAngle + extraRaise), cos = Math.cos(raisedVisorAngle + extraRaise)
  const extraSin = Math.sin(extraRaise), extraCos = Math.cos(extraRaise)
  const [pivotY, pivotZ] = visorHinge
  const points = position.points.map((value, index) => {
    const axis = index % 3
    const x = closed.points[index - axis]
    const y = closed.points[index + 1 - axis]
    const z = closed.points[index + 2 - axis]
    const jaw = ox ? (1 - MathUtils.smoothstep(y, .32, .48)) * MathUtils.smoothstep(z, .07, .36) : 0
    if (axis === 0) return value + Math.sign(x) * .057 * jaw * MathUtils.smoothstep(Math.abs(x), .24, .43)
    const coverage = 1 - MathUtils.smoothstep(Math.abs(x), muzzleHalfWidth + .022, .54 + .08 * jaw)
    const front = MathUtils.smoothstep(z, .18, .50)
    const noseArea = ox ? 1 - .78 * MathUtils.smoothstep(y, .36, .62) : 1
    const extension = muzzleDepth ? Math.max(0, muzzleDepth - z) * coverage * Math.max(front, .79 * jaw) * noseArea : 0
    const drop = (beast ? eyeDrop * MathUtils.smoothstep(y, .126, .46)
      : eyeDrop ? eyeDrop - .058 * (1 - MathUtils.smoothstep(y, .025, .254)) : 0) * front
    if (!raised) return value + (axis === 1 ? drop : extension)
    if (!extraRaise) return value + (axis === 1 ? drop * cos + extension * sin : extension * cos - drop * sin)
    const dy = position.points[index + 1 - axis] - pivotY
    const dz = position.points[index + 2 - axis] - pivotZ
    const swung = axis === 1 ? pivotY + dy * extraCos + dz * extraSin : pivotZ - dy * extraSin + dz * extraCos
    return swung + (axis === 1 ? drop * cos + extension * sin : extension * cos - drop * sin)
  })
  return { points, triangles: position.triangles }
}
