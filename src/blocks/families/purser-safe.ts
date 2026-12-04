import { Block, Item } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { enclosingBox } from '../geometry'
import { NamedStateBlock } from './named-state-block'
import { turnedOffset, turnedParts } from './quarter-turn'

export const safeSymbols = ['Anker', 'Stern', 'Krone', 'Steuerrad'] as const
export type SafeCode = readonly [number, number, number]
const CODES = safeSymbols.length ** 3
const OPEN = CODES * 4

/** Dials sit above the door, read from the left when facing the safe from local +Z. */
const dialOffsets: readonly Vec3[] = [[-1, 1, 0], [0, 1, 0], [1, 1, 0]]

export const safeDialId = (symbol: number) => Block.SafeDial + symbol
export function safeDoorId([a, b, c]: SafeCode, bearing: number) {
  return Block.SafeDoor + ((a * 4 + b) * 4 + c) * 4 + bearing % 4
}

/** A bar on every side points up, right, down or left for the four symbols. */
function dial(symbol: number): BoxParts {
  const along: BoxParts = [
    [[.44, .5, 0], [.56, .9, 1]], [[.5, .44, 0], [.9, .56, 1]], [[.44, .1, 0], [.56, .5, 1]], [[.1, .44, 0], [.5, .56, 1]],
  ]
  const across: BoxParts = [
    [[0, .5, .44], [1, .9, .56]], [[0, .44, .5], [1, .56, .9]], [[0, .1, .44], [1, .5, .56]], [[0, .44, .1], [1, .56, .5]],
  ]
  return [[[.1, .1, .1], [.9, .9, .9]], [[.4, .4, 0], [.6, .6, 1]], [[0, .4, .4], [1, .6, .6]], along[symbol], across[symbol]]
}

function combination(code: SafeCode, bearing: number): BlockUseLink[] {
  return dialOffsets.map((offset, wheel) => {
    const state = safeDialId(code[wheel])
    return { offset: turnedOffset(offset, bearing), from: state, to: state }
  })
}

/** Each dial steps through four engraved symbols. */
export class SafeDial extends NamedStateBlock {
  constructor() {
    super(Block.SafeDial, `Tresorrad · ${safeSymbols[0]}`, '#c7a24a', {
      category: 'metal', pattern: 'polished', build: false, drop: Item.CopperIngot, shape: dial(0),
      useReplacement: safeDialId(1), useTone: 1319, toneVoice: 'bowl',
    })
  }

  override get stateCount() { return safeSymbols.length }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = dial(offset)
    return this.namedState(offset, `Tresorrad · ${safeSymbols[offset]}`, {
      useReplacement: safeDialId((offset + 1) % safeSymbols.length),
    }, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

const closedDoor: BoxParts = [[[0, 0, .2], [1, 1, .8]], [[.42, .4, .1], [.58, .6, .9]], [[.3, .46, .08], [.7, .54, .92]]]
const openDoor: BoxParts = [[[0, 0, .2], [.12, 1, .8]], [[.88, 0, .2], [1, 1, .8]], [[0, .9, .2], [1, 1, .8]]]

/** The purser's safe opens once when all three dials show the combination chosen for this ship. */
export class SafeDoor extends NamedStateBlock {
  constructor() {
    super(Block.SafeDoor, 'Tresor des Zahlmeisters · verschlossen', '#4a5258', {
      category: 'metal', pattern: 'stormRivets', build: false, drop: Item.IronIngot, shape: closedDoor,
      useReplacement: Block.SafeDoor + OPEN, useLinks: combination([0, 0, 0], 0),
      useBlockedNotice: 'Der Riegel hält. Die drei Räder zeigen noch nicht die Kombination der Messingtafeln.',
    })
  }

  override get stateCount() { return OPEN + 2 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = turnedParts(offset >= OPEN ? openDoor : closedDoor, offset % 2)
    const geometry = { render: 'furniture', parts, box: enclosingBox(parts) } as const
    if (offset >= OPEN) {
      return this.namedState(offset, 'Tresor des Zahlmeisters · offen', {
        solid: false, useReplacement: undefined, useLinks: undefined, useBlockedNotice: undefined, useTone: 196, toneVoice: 'bowl',
      }, geometry)
    }
    const bearing = offset % 4, index = Math.floor(offset / 4)
    const code: SafeCode = [Math.floor(index / 16), Math.floor(index / 4) % 4, index % 4]
    return this.secondaryState(offset, { useReplacement: Block.SafeDoor + OPEN + bearing % 2, useLinks: combination(code, bearing) }, geometry)
  }
}
