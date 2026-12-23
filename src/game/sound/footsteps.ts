import { FootfallClock, type Footstep as Cue } from 'slop3.js/audio/footfalls'
import type { BlockReader } from '../../world/grid'
import type { PlayerController } from '../player'
import { groundContact, type GroundContact } from './surfaces'

export interface Footstep extends Cue { ground?: GroundContact }
type PlayerMotion = Pick<PlayerController, 'pose' | 'grounded' | 'swimming' | 'flying' | 'travel' | 'takeoff'>

/** Level of the push into a jump, and how far below the rising feet its ground lies. */
const TAKEOFF_STRENGTH = .5
const TAKEOFF_REACH = .15

export class Footsteps {
  private readonly clock = new FootfallClock()

  reset() { this.clock.reset() }

  update(player: PlayerMotion, read: BlockReader, fast: boolean): Footstep | undefined {
    const { walk, swim, climb } = player.travel
    const mode = player.flying ? 'fly' : player.swimming ? 'swim' : climb > 0 ? 'climb' : player.grounded ? 'ground' : 'air'
    const travel = mode === 'ground' ? walk : mode === 'swim' ? swim : climb
    const cue = this.clock.update(mode, travel, player.pose.position[1], fast)
    if (player.takeoff) {
      const [x, y, z] = player.pose.position
      return { event: 'step', strength: TAKEOFF_STRENGTH, ground: groundContact([x, y - TAKEOFF_REACH, z], read) }
    }
    return cue && (cue.event === 'step' || cue.event === 'land')
      ? { ...cue, ground: groundContact(player.pose.position, read) } : cue
  }
}
