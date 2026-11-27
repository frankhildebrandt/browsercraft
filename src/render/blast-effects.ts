import { blocks } from '../blocks/catalog'
import type { Sound } from '../game/audio'
import { shakeFor } from '../game/camera-shake'
import type { Pose } from '../game/player'
import type { TntFuse } from '../game/tnt/explosives'
import type { TntExplode } from '../multiplayer/protocol'
import type { Vec3 } from '../world/grid'
import type { Renderer } from './renderer'

/** Beyond this distance in blocks a blast is only heard and felt, not shown. */
const VISIBLE_RANGE = 72
const MAX_DEBRIS = 42

/** Spread the debris over the whole crater: every n-th broken cell, up to the debris budget. */
function debrisPieces(removed: TntExplode['removed']) {
  const stride = Math.max(1, Math.ceil(removed.length / MAX_DEBRIS))
  return removed.filter((_, index) => index % stride === 0).flatMap(([x, y, z, block]) => {
    const color = blocks[block]?.color
    return color ? [{ cell: [x, y, z] as Vec3, color }] : []
  })
}

/** Presents burning charges and blasts on the client: the pulsing charge, hiss, flash, debris, smoke, boom and shake. */
export class BlastEffects {
  constructor(private readonly renderer: Pick<Renderer, 'particles' | 'charges' | 'flare'>,
    private readonly audio: Pick<Sound, 'blast' | 'fuse'>, private readonly shake: (amount: number) => void) {}

  /** Show a lit charge; `audible` also plays its fuse for a listener at `listener`. */
  primed(fuse: TntFuse, listener: Pose, audible: boolean) {
    this.renderer.charges.add(fuse)
    if (audible) this.audio.fuse({ cell: fuse.cell, listener })
  }

  /** Replace a charge by its blast as seen and heard from `listener`; `playing` adds sound and shake. */
  exploded({ id, cell, removed }: TntExplode, listener: Pose, playing: boolean) {
    this.renderer.charges.remove(id)
    const center: Vec3 = [cell[0] + .5, cell[1] + .5, cell[2] + .5]
    const [x, y, z] = listener.position
    const distance = Math.hypot(center[0] - x, center[1] - y, center[2] - z)
    if (distance <= VISIBLE_RANGE) {
      this.renderer.particles.debris(center, debrisPieces(removed))
      this.renderer.particles.smoke(center)
      this.renderer.flare(center)
    }
    if (!playing) return
    this.audio.blast({ cell, listener })
    this.shake(shakeFor(distance))
  }

  clear() { this.renderer.charges.clear() }
}
