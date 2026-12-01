import type { FolkId } from '../../characters/catalog'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { pairedSlot } from '../../characters/wardrobe'
import type { HeroGearRig } from './hero-gear-rig'
import { coversCalf } from './fitted-legs'
import { fitLegProtection, isTailoredLeg } from './tailored-leg'
import { isSoftPiece } from './fitted-wear'
import { catalogue } from './hero-gear-body-catalogue'
import { finish, lining, mount, sections, type BodySlot, type Section } from './hero-gear-body-fit'
import { PixelMesh } from './pixel-mesh'
import { wearTrailBoot } from './trail-boot'
import { lowerLegLength } from './rig-dimensions'

const openToes = new Set<FolkId>(['ox', 'satyr', 'lynx'])

function wearLining(rig: HeroGearRig, slot: BodySlot, bone: string, rows: Section[], patterned = false) {
  if (rows.length < 2) return
  const mesh = new PixelMesh(), gear = rig.appearance.gear[slot]
  lining(mesh, rows, gear, finish(slot, gear), patterned)
  mount(rig, slot, bone, mesh.mesh())
}

function protectLeg(rig: HeroGearRig, side: number, label: string) {
  const slot = pairedSlot('legs', side), gear = rig.appearance.gear[slot]
  if (!gear.piece) return
  const thigh = `Bein_${label}`, shin = `Stiefel_${label}`
  const bones = [thigh, shin]
  const ownSide = (x: number) => x * side > 0
  const calf = sections(rig, [shin], [.322], .009, ownSide)[0]
  if (!calf) return
  const limb = (x: number, _y: number, z: number) => ownSide(x) && Math.abs(x - calf.x) < calf.width * .61
    && Math.abs(z - calf.z) < calf.depth * .78
  const variant = bodyGearVariant('legs', gear.piece)?.id
  if (isTailoredLeg(variant)) {
    const upper = new PixelMesh(), knee = new PixelMesh(), lower = new PixelMesh()
    fitLegProtection(upper, knee, lower, variant, gear, calf.width / .17, side)
    for (const [joint, mesh] of [[thigh, upper], [`Knie_${label}`, knee], [shin, lower]] as const) {
      const part = mesh.mesh()
      part.scale.z = Math.max(.85, Math.min(1.3, calf.depth / calf.width))
      rig.mount(slot, joint, part)
    }
    return
  }
  const cloth = isSoftPiece(gear), long = cloth && coversCalf(gear)
  if (cloth) {
    const bottom = long ? .422 : .525
    const upper = sections(rig, bones, [bottom, bottom + .013, .56, .64, .708, .736, .749], .011, limb)
    const allowance = gear.piece === 5 ? .058 : gear.piece === 1 ? .036 : .008
    const breeches = upper.map(row => {
      const gathering = Math.sin(Math.PI * (row.y - bottom) / (.749 - bottom))
      return { ...row, width: row.width + allowance * gathering, depth: row.depth + allowance * gathering }
    })
    wearLining(rig, slot, thigh, breeches, true)
    if (long) {
      const lower = sections(rig, bones, [.181, .195, .25, .31, .372, .422, .444], .009, ownSide)
      wearLining(rig, slot, shin, lower)
    }
    if (gear.piece === 2 || gear.piece === 5) {
      const knee = sections(rig, bones, gear.piece === 2 ? [.385, .394, .425, .455, .467] :
        [.351, .364, .39, .419], .018, limb)
      wearLining(rig, slot, shin, knee, true)
    }
    return
  }
  const guard = sections(rig, bones, [.376, .388, .425, .454, .488, .496], .01, limb).map(row => ({
    ...row, x: calf.x, width: Math.min(row.width, calf.width * 1.06), depth: Math.min(row.depth, calf.depth * 1.16),
  }))
  if (guard.length >= 2) {
    wearLining(rig, slot, shin, guard)
    mount(rig, slot, `Knie_${label}`, catalogue(rig, slot, gear, guard, [.78, .92, .91]))
  }
  if (gear.piece === 3 || variant === 'sideLeg') {
    const upper = sections(rig, bones, [.477, .493, .545, .60, .612], .01, limb)
    if (upper.length >= 2) {
      wearLining(rig, slot, thigh, upper)
      mount(rig, slot, thigh, catalogue(rig, slot, gear, upper, [.82, .97, .90]))
    }
  }
}

function wearFoot(rig: HeroGearRig, side: number, label: string) {
  const slot = pairedSlot('feet', side), gear = rig.appearance.gear[slot]
  if (!gear.piece) return
  const shin = `Stiefel_${label}`, foot = `Fuss_${label}`, bones = [shin, foot]
  const ownSide = (x: number) => side * x > 0
  const openToe = openToes.has(rig.anatomy)
  const sandal = gear.piece === 6 || bodyGearVariant('feet', gear.piece)?.id === 'strapSandal'
  const ankle = openToe ? .155 : .124
  const sole = sections(rig, bones, openToe ? [.136, .146, .162, .178, .189] :
    [.015, .027, .048, .073, .095, .118, .145], .008, ownSide)
  if (sole.length < 2) return
  if (!openToe && gear.piece === 2) {
    const calf = new PixelMesh(), shoe = new PixelMesh()
    const widest = Math.max(...sole.map(row => row.width))
    wearTrailBoot(calf, shoe, gear, widest / .177, rig.anatomy, side)
    const shaft = calf.mesh(), lower = shoe.mesh()
    lower.position.y = lowerLegLength
    lower.geometry.computeBoundingBox()
    const box = lower.geometry.boundingBox!
    const front = Math.max(...sole.map(row => row.z + row.depth / 2))
    const heel = Math.min(...sole.map(row => row.z - row.depth / 2))
    lower.scale.z = (front - heel) / (box.max.z - box.min.z)
    lower.position.z = heel - box.min.z * lower.scale.z
    rig.mount(slot, shin, shaft)
    rig.mount(slot, foot, lower)
    return
  }
  if (sandal) {
    const edge = sole.slice(0, 2), strap = sole.slice(-3)
    wearLining(rig, slot, foot, edge)
    wearLining(rig, slot, foot, strap, true)
  } else {
    wearLining(rig, slot, foot, sole)
  }
  if (!openToe && (!sandal || gear.piece > 6)) mount(rig, slot, foot, catalogue(rig, slot, gear, sole))
  const top = sandal ? ankle + .047 : gear.piece === 5 ? .375 : .293
  const shaft = sections(rig, bones, [ankle, ankle + .012, (ankle + top) / 2, top - .013, top], .012, ownSide)
  if (shaft.length >= 2) {
    wearLining(rig, slot, shin, shaft, true)
    if (openToe || (!isSoftPiece(gear) && !sandal)) mount(rig, slot, shin, catalogue(rig, slot, gear, shaft))
  }
}

export function attachHeroLegGear(rig: HeroGearRig) {
  for (const [side, label] of [[-1, 'left'], [1, 'right']] as const) {
    protectLeg(rig, side, label)
    wearFoot(rig, side, label)
  }
}
