import { Mesh } from 'three'
import type { Object3D } from 'three'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { CharacterMotion } from './character-motion'
import type { Vec3 } from '../../world/grid'
import { softBackCut } from './fitted-wear'
import { TAU } from './motion-pose'

export const capeMeshName = 'Mantelstoff'
export const capeTargetName = 'Mantelzug'
export const wearsMovingCape = (gear: Gear) => (bodyGearVariant('back', gear.piece)?.id ?? softBackCut(gear)) === 'shortCape'

/** The moving torso pulls the hem backward and alternates the pull with the strides. */
export function capeGoal(motion: CharacterMotion, phase: number): Vec3 {
  const angle = phase * TAU
  if (motion === 'Walk') return [.23 + .12 * Math.cos(angle * 2 - .45), .23 * Math.sin(angle - .38), 0]
  if (motion === 'Run') return [.63 + .16 * Math.cos(angle * 2 - .45), .34 * Math.sin(angle - .38), 0]
  return [0, 0, 0]
}

/** Let the cloth lag behind animation blends and rebound gently after a stop. */
export function followCape(model: Object3D) {
  const mesh = model.getObjectByName(capeMeshName)
  const target = model.getObjectByName(capeTargetName)
  if (!(mesh instanceof Mesh) || !mesh.morphTargetInfluences || !target) return
  const weights = mesh.morphTargetInfluences
  const velocity = [0, 0]
  return (seconds: number) => {
    const dt = Math.max(0, Math.min(seconds, .10))
    const decay = 11, frequency = 22
    const a = Math.exp(-decay * dt), s = Math.sin(frequency * dt), c = Math.cos(frequency * dt)
    const force = [target.position.x, target.position.y]
    for (const axis of [0, 1]) {
      const from = weights[axis] - force[axis]
      const bend = (velocity[axis] + decay * from) / frequency
      const rest = a * (from * c + bend * s)
      velocity[axis] = a * frequency * (-from * s + bend * c) - decay * rest
      weights[axis] = force[axis] + rest
    }
  }
}
