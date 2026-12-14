import { Drape, drapeTarget } from 'slop3.js/animation/drape'
import { Mesh } from 'three'
import type { Object3D } from 'three'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { CharacterMotion } from './character-motion'
import type { Vec3 } from '../../world/grid'
import { softBackCut } from './fitted-wear'

export const capeMeshName = 'Mantelstoff'
export const capeTargetName = 'Mantelzug'
export const wearsMovingCape = (gear: Gear) => (bodyGearVariant('back', gear.piece)?.id ?? softBackCut(gear)) === 'shortCape'

/** The moving torso pulls the hem backward and alternates the pull with the strides. */
export function capeGoal(motion: CharacterMotion, phase: number): Vec3 {
  if (motion === 'Walk') return drapeTarget(phase, .23, .12, .23)
  if (motion === 'Run') return drapeTarget(phase, .63, .16, .34)
  return [0, 0, 0]
}

/** Let the cloth lag behind animation blends and rebound gently after a stop. */
export function followCape(model: Object3D) {
  const mesh = model.getObjectByName(capeMeshName)
  const target = model.getObjectByName(capeTargetName)
  if (!(mesh instanceof Mesh) || !mesh.morphTargetInfluences || !target) return
  const cloth = new Drape(mesh.morphTargetInfluences)
  return (seconds: number) => { cloth.step(seconds, target.position.x, target.position.y) }
}
