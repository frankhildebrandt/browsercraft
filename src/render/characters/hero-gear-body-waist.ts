import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { characterBuild } from './character-build'
import { mount, type Section } from './hero-gear-body-fit'
import type { HeroGearRig } from './hero-gear-rig'
import { fitWaist, isTailoredWaist } from './tailored-waist'

/** Scale the original hanging, animated apron and its belt from the actual waist measurement. */
export function tailoredWaist(rig: HeroGearRig, rows: Section[]) {
  const { gear, features } = rig.appearance
  const cut = bodyGearVariant('waist', gear.waist.piece)?.id
  if (!isTailoredWaist(cut)) return false
  const parts = fitWaist(cut, gear.waist, gear.chest, characterBuild(features))
  parts[0].geometry.computeBoundingBox()
  const bounds = parts[0].geometry.boundingBox!
  const width = Math.max(...rows.map(row => row.width)), depth = Math.max(...rows.map(row => row.depth))
  for (const part of parts) {
    part.scale.set(width / (bounds.max.x - bounds.min.x), 1, depth / (bounds.max.z - bounds.min.z))
    mount(rig, 'waist', 'Koerper', part)
  }
  return true
}
