import type { BlockReader } from '../../world/grid'
import type { PlayerController } from '../player'
import type { SoundSurface } from './samples'
import { groundSound } from './surfaces'

export type Footfall = 'step' | 'land' | 'wade' | 'splash' | 'climb'
type PlayerMotion = Pick<PlayerController, 'pose' | 'grounded' | 'swimming' | 'flying' | 'travel'>
type Mode = 'ground' | 'air' | 'swim' | 'climb' | 'fly'

/** Pace follows swept movement, so holding a key against a wall stays quiet. */
export class Footsteps {
  private mode?: Mode
  private distance = 0
  private peak?: number
  private previousY?: number

  constructor(private readonly play: (surface: SoundSurface, event: Footfall, strength: number) => void) {}

  reset() {
    this.mode = undefined
    this.distance = 0
    this.peak = undefined
    this.previousY = undefined
  }

  update(player: PlayerMotion, read: BlockReader, fast: boolean) {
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
      this.play('water', 'splash', Math.min(1, .55 + drop * .15))
      return
    }
    if (mode === 'ground' && before === 'air' && drop > .35) {
      this.play(groundSound(player.pose.position, read), 'land', Math.min(1, .52 + drop * .16))
      return
    }
    this.distance += mode === 'ground' ? walk : mode === 'swim' ? swim : climb
    const stride = mode === 'ground' ? fast ? 1.36 : 1.12 : mode === 'swim' ? 1.45 : .72
    if (this.distance < stride) return
    this.distance %= stride
    if (mode === 'swim') this.play('water', 'wade', .6)
    else if (mode === 'climb') this.play('wood', 'climb', .55)
    else this.play(groundSound(player.pose.position, read), 'step', fast ? .9 : .68)
  }
}
