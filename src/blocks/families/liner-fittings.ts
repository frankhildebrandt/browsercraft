import { Block as B, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox } from '../geometry'
import type { LightEmission } from '../light'
import { DecorativeBlock } from './decorative-block'
import { NamedStateBlock } from './named-state-block'

const bellBody: BoxParts = [
  [[.42, .84, .42], [.58, 1, .58]], [[.32, .66, .32], [.68, .84, .68]],
  [[.24, .44, .24], [.76, .68, .76]], [[.16, .3, .16], [.84, .46, .84]],
]
const clapper = (swung: boolean): BoxParts => [...bellBody, swung ? [[.58, .1, .44], [.72, .26, .56]] : [[.44, .08, .44], [.56, .24, .56]]]

/** Struck on every use, the bell alternates between two clapper positions. */
export class ShipBell extends NamedStateBlock {
  constructor() {
    super(B.ShipBell, 'Schiffsglocke · glasen', '#c9a04a', {
      category: 'metal', pattern: 'polished', build: false, drop: Item.CopperIngot, shape: clapper(false),
      useReplacement: B.ShipBell + 1, useTone: 659, toneVoice: 'bowl',
    })
  }

  override get stateCount() { return 2 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = clapper(true)
    return this.secondaryState(offset, { useReplacement: this.id }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

const spark: LightEmission = {
  kind: 'glow', color: 0x9fc8ff, reach: 7, power: 6, height: .75, flicker: true,
  particles: { color: [.9, 1.5, 2.6] }, distant: { color: [.6, .78, 1], core: [1.4, 1.9, 2.8] },
}
const apparatus: BoxParts = [
  [[.04, 0, .1], [.96, .5, .9]], [[.1, .5, .2], [.42, .86, .8]], [[.56, .5, .34], [.72, .96, .5]],
  [[.76, .5, .34], [.92, .96, .5]], [[.52, .5, .62], [.94, .6, .84]],
]

/** Pressing the key closes the spark gap of the rotary transmitter until the next press. */
export class MarconiSet extends NamedStateBlock {
  constructor() {
    super(B.MarconiSet, 'Marconi-Funkentelegraf · Rufzeichen MGY', '#5a4632', {
      category: 'interior', pattern: 'panel', build: false, drop: Item.CopperIngot, shape: apparatus,
      useReplacement: B.MarconiSet + 1, useTone: 880, toneVoice: 'pipe',
    })
  }

  override get stateCount() { return 2 }

  override stateAt(offset: number): BlockType {
    return offset ? this.namedState(offset, 'Marconi-Funkentelegraf · Taste gedrückt', { useReplacement: this.id, light: spark }) : this
  }
}

/** The opening at the top of a funnel. The renderer draws a plume above the smoking state. */
export class FunnelCrown extends NamedStateBlock {
  constructor() {
    super(B.FunnelCrown, 'Rauchabzug · kalt', '#1b1c1f', { category: 'metal', pattern: 'hullRivets', build: false, drop: Item.IronIngot })
  }

  override get stateCount() { return 2 }

  override stateAt(offset: number): BlockType {
    return offset ? this.namedState(offset, 'Rauchabzug · unter Dampf') : this
  }
}

const fireLight: LightEmission = {
  kind: 'glow', color: 0xff7b2e, reach: 13, power: 12, height: .5, flicker: true,
  particles: { color: [2.6, 1.1, .3] }, distant: { color: [1, .42, .12], core: [3, 1.6, .6] },
}

/** One furnace mouth of a Scotch boiler: it burns after the first use and can be drawn again. */
export function boilerFurnace(lit: boolean) {
  return new DecorativeBlock(lit ? B.LitBoilerFurnace : B.BoilerFurnace,
    lit ? 'Brennende Kesselfeuerung' : 'Kesselfeuerung · anheizen', lit ? '#c8592a' : '#34363a', {
      category: 'metal', pattern: lit ? 'furnaceFire' : 'furnaceDoors', build: !lit, drop: B.BoilerFurnace,
      useReplacement: lit ? B.BoilerFurnace : B.LitBoilerFurnace, light: lit ? fireLight : undefined,
      ingredients: lit ? undefined : [[B.BoilerShell, 1], [Item.IronIngot, 1], [B.Coal, 1]],
    })
}
