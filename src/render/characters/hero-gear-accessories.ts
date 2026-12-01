import { attachArmGear } from './hero-gear-arm'
import { attachHeroBack } from './hero-gear-back'
import { attachHeroGlove } from './hero-gear-gloves'
import { attachHeroHelmet } from './hero-gear-head'
import type { HeroGearRig } from './hero-gear-rig'

export { fitHeroViewHand } from './hero-gear-gloves'

/** Fit all head, back and arm slots in the rest pose, inheriting motion from the figure's own bones. */
export function attachHeroAccessories(rig: HeroGearRig) {
  attachHeroHelmet(rig)
  attachHeroBack(rig)
  for (const side of [-1, 1]) {
    attachArmGear(rig, side)
    attachHeroGlove(rig, side)
  }
}
