import { Block, Item } from '../../world/block-ids'
import { crownLink, furnaceLinks } from '../../world/prefabs/island/parts/titanic/machinery-plan'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { enclosingBox } from '../geometry'
import type { LightEmission } from '../light'
import { NamedStateBlock } from './named-state-block'
import { turnedOffset } from './quarter-turn'

const BOILERS = 5
const OPEN = BOILERS * 4

export function stopValveId(boiler: number, bearing: number, open = false) {
  return Block.StopValve + (open ? OPEN : boiler * 4 + bearing % 4)
}

function handwheel(open: boolean): BoxParts {
  const rise = open ? .12 : 0
  return [
    [[.3, 0, .3], [.7, .16, .7]], [[.42, .16, .42], [.58, .62 + rise, .58]],
    [[.14, .6 + rise, .44], [.86, .7 + rise, .56]], [[.44, .6 + rise, .14], [.56, .7 + rise, .86]],
    [[.62, .22, .38], [.9, .5, .62]],
  ]
}

const steamLeak: LightEmission = {
  kind: 'glow', color: 0xfff0d8, reach: 5, power: 3, height: .9,
  particles: { color: [1.5, 1.5, 1.5], motion: 'mist' }, distant: { color: [.9, .9, .9], core: [1.6, 1.6, 1.6] },
}

/** Require three burning furnaces of the harbour boiler and send its smoke up the third funnel. */
function steamLine(boiler: number, bearing: number): BlockUseLink[] {
  const fires = furnaceLinks(boiler).map((offset): BlockUseLink =>
    ({ offset: turnedOffset(offset, bearing), from: Block.LitBoilerFurnace, to: Block.LitBoilerFurnace }))
  return [...fires, { offset: turnedOffset(crownLink, bearing), from: Block.FunnelCrown, to: Block.FunnelCrown + 1 }]
}

/** The main stop valve admits steam to the engine room once the chosen boiler is fired. It stays open afterwards. */
export class StopValve extends NamedStateBlock {
  constructor() {
    super(Block.StopValve, 'Hauptabsperrventil · geschlossen', '#b9502f', {
      category: 'metal', pattern: 'metal', build: false, drop: Item.IronIngot, shape: handwheel(false),
      useReplacement: stopValveId(0, 0, true), useLinks: steamLine(0, 0),
      useBlockedNotice: 'Kein Dampfdruck. Alle drei Feuerungen des Hafenkessels müssen brennen.',
    })
  }

  override get stateCount() { return OPEN + 1 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    if (offset < OPEN) return this.secondaryState(offset, { useLinks: steamLine(Math.floor(offset / 4), offset % 4) })
    const parts = handwheel(true)
    return this.namedState(offset, 'Hauptabsperrventil · geöffnet · 215 psi', {
      useReplacement: undefined, useLinks: undefined, useBlockedNotice: undefined, useTone: 98, toneVoice: 'pipe', light: steamLeak,
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
