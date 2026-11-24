import { bodyGearVariant } from '../../characters/body-gear-catalog'
import type { BodyGearCategory, BodyGearVariant } from '../../characters/body-gear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { ArmorFit } from './armor-fit'
import { backDesigns } from './back-designs'
import { beltDesigns } from './belt-designs'
import { bootDesigns } from './boot-designs'
import { bracerDesigns } from './bracer-designs'
import { chestDesigns } from './chest-designs'
import type { GearDesign } from './gear-design'
import { gloveDesigns } from './glove-designs'
import { wearGripGlove, wearLayeredBracer } from './hand-surfaces'
import { legDesigns } from './leg-designs'
import { plateEngraving, strikePlates } from './folk-plate'
import type { Finish, PixelMesh } from './pixel-mesh'
import { shade } from './pixel-mesh'
import { isTailoredChest, wearTailoredChest } from './tailored-chest'
import type { TailoredChest } from './tailored-chest'
import { isTailoredLeg, wearTailoredLeg } from './tailored-leg'
import type { TailoredLeg } from './tailored-leg'
import { isTailoredBack, wearTailoredBack } from './tailored-back'
import type { TailoredBack } from './tailored-back'
import { isTailoredWaist, wearTailoredWaist } from './tailored-waist'
import type { TailoredWaist } from './tailored-waist'
import { wearBuckleCuff } from './tailored-sleeve'

const designs: Record<Exclude<BodyGearVariant, TailoredChest | TailoredLeg | TailoredBack | TailoredWaist | 'gripGlove' | 'scaleCuff' | 'buckleCuff'>, GearDesign> = {
  ...chestDesigns, ...gloveDesigns, ...bootDesigns, ...bracerDesigns, ...beltDesigns, ...legDesigns, ...backDesigns,
}

export function wearGearVariant(mesh: PixelMesh, category: BodyGearCategory, gear: Gear, position: Vec3,
  dimensions: Vec3, mirror: number, facing: 1 | -1, armorFinish?: Finish) {
  const item = bodyGearVariant(category, gear.piece)
  if (!item) return false
  const metal = item.material === 'Platte' || item.material === 'Lamellen'
  const fit = new ArmorFit(mesh, gear, position, dimensions, { mirror, facing, finish: metal ? armorFinish : 'matte',
    heavy: item.material === 'Platte' })
  if (isTailoredChest(item.id)) {
    wearTailoredChest(fit, item.id)
    return true
  }
  if (isTailoredLeg(item.id)) {
    wearTailoredLeg(fit, fit, fit, item.id)
    return true
  }
  if (isTailoredBack(item.id)) {
    wearTailoredBack(fit, item.id)
    return true
  }
  if (isTailoredWaist(item.id)) {
    wearTailoredWaist(fit, fit, item.id)
    return true
  }
  if (item.id === 'gripGlove') {
    wearGripGlove(fit)
    return true
  }
  if (item.id === 'scaleCuff') {
    const leather = new ArmorFit(mesh, gear, position, dimensions, { mirror, facing, finish: 'matte' })
    wearLayeredBracer(leather, fit)
    return true
  }
  if (item.id === 'buckleCuff') {
    wearBuckleCuff(fit)
    return true
  }
  const { lining, plates, engraving, wraps } = designs[item.id]
  if (lining) fit.box(0, 0, 0, ...lining, shade(fit.primary, .67), false)
  strikePlates(fit, plates, 1, wraps ?? category === 'back')
  plateEngraving(fit, engraving)
  return true
}
