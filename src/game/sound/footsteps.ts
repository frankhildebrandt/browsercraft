import type { BlockReader } from '../../world/grid'
import type { PlayerController } from '../player'
import { groundContact, type GroundContact } from './surfaces'

type Footfall = 'step' | 'land' | 'wade' | 'splash' | 'climb'
export interface Footstep { event: Footfall; strength: number; ground?: GroundContact }
type PlayerMotion = Pick<PlayerController, 'pose' | 'grounded' | 'swimming' | 'flying' | 'travel'>
type Mode = 'ground' | 'air' | 'swim' | 'climb' | 'fly'

/** Pace follows swept movement, so holding a key against a wall stays quiet. */
export class Footsteps {
  private mode?: Mode
  private distance = 0
  private peak?: number
  private previousY?: number

  reset() {
    this.mode = undefined
    this.distance = 0
    this.peak = undefined
    this.previousY = undefined
  }

  update(player: PlayerMotion, read: BlockReader, fast: boolean): Footstep | undefined {
    const y = player.pose.position[1]
    if (this.previousY !== undefined && Math.abs(y - this.previousY) > 3) this.reset()
    this.previousY = y
    const { walk, swim, climb } = player.travel
    const mode: Mode = player.flying ? 'fly' : player.swimming ? 'swim' : climb > 0 ? 'climb' : player.grounded ? 'ground' : 'air'
    const before = this.mode
    this.mode = mode
    if (mode !== before) this.distance = 0

    if (mode === 'air') {
      if (before === 'ground' || this.peak !== undefined) this.peak = Math.max(y, this.peak ?? y)
      return
    }
    const drop = (this.peak ?? y) - y
    this.peak = undefined
    if (mode === 'fly') return
    if (mode === 'swim' && before && before !== 'swim' && before !== 'fly') {
      return { event: 'splash', strength: Math.min(1, .55 + drop * .15) }
    }
    if (mode === 'ground' && before === 'air' && drop > .35) {
      return { event: 'land', strength: Math.min(1, .52 + drop * .16), ground: groundContact(player.pose.position, read) }
    }
    this.distance += mode === 'ground' ? walk : mode === 'swim' ? swim : climb
    const stride = mode === 'ground' ? fast ? 1.36 : 1.12 : mode === 'swim' ? 1.45 : .72
    if (this.distance < stride) return
    this.distance %= stride
    if (mode === 'swim') return { event: 'wade', strength: .6 }
    if (mode === 'climb') return { event: 'climb', strength: .55 }
    return { event: 'step', strength: fast ? .9 : .68, ground: groundContact(player.pose.position, read) }
  }
}
