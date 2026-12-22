import { blocks } from '../blocks/catalog'
import type { Sound } from '../game/audio'
import type { Session } from '../game/session'
import { architectureStates, toggledGate } from '../world/architecture-blocks'
import type { BlockChange } from '../world/block-change'
import { Block } from '../world/block-ids'
import { doorStates } from '../world/construction'
import { sameCell } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { Hit } from '../world/raycast'
import type { Renderer } from './renderer'

export class BlockEffects {
  constructor(private readonly renderer: Pick<Renderer, 'particles'>, private readonly audio: Pick<Sound, 'play' | 'resonate' | 'chip'>) {}

  /** Sound one stroke at the block the player works on, and knock a few chips off it unless it is indestructible. */
  chip(session: Session, hit: Hit) {
    const { color, hardness } = blocks[hit.block]
    if (Number.isFinite(hardness)) this.renderer.particles.chip(this.impactPoint(session, hit), hit.face, color)
    this.audio.chip(hit.block, { cell: hit.cell, listener: session.player.pose })
  }

  remote(session: Session, change: BlockChange, previous: number, hit: Hit | null, playing: boolean) {
    const { cell, block } = change
    if (change.kind === 'gravity' && playing && change.driftFrom) this.drift(session, change.driftFrom, cell, block)
    if (change.kind !== 'edit') return
    const tone = blocks[previous]?.useReplacement === block ? blocks[block]?.useTone : undefined
    if (tone !== undefined) {
      if (playing) this.audio.resonate(tone, { cell, listener: session.player.pose }, blocks[block].toneVoice)
      return
    }
    const placed = block !== Block.Air
    const [x, y, z] = session.player.eye
    const material = placed ? block : previous
    const color = blocks[material]?.color
    if (doorStates[material]?.upper || !color || Math.hypot(x - cell[0], y - cell[1], z - cell[2]) >= 9) return
    const toggled = (doorStates[previous] && doorStates[block]) || toggledGate(previous) === block
    if (!toggled) {
      const aimed = !placed && hit && hit.block === previous && sameCell(hit.cell, cell)
      this.renderer.particles.burst(cell, aimed ? hit.face : [0, 1, 0], color, placed, aimed ? this.impactPoint(session, hit) : undefined)
    }
    if (playing) {
      const open = doorStates[block]?.open ?? architectureStates.get(block)?.open
      this.audio.play(toggled ? open ? 'open' : 'close' : placed ? 'place' : 'mine', material,
        { cell, listener: session.player.pose })
    }
  }

  private drift(session: Session, from: Vec3, to: Vec3, block: number) {
    const [x, y, z] = session.player.pose.position
    if (Math.hypot(from[0] - x, from[1] - y, from[2] - z) > 24) return
    this.renderer.particles.burst(from, [to[0] - from[0], 0, to[2] - from[2]], blocks[block].color, true)
  }

  private impactPoint(session: Session, hit: Hit): Vec3 {
    const { eye, direction } = session.player
    return eye.map((coordinate, axis) => coordinate + direction[axis] * hit.distance) as Vec3
  }
}
