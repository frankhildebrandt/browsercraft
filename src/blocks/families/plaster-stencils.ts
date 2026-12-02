import { Block as B } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections, enclosingBox, oriented } from '../geometry'
import { DecorativeBlock } from './decorative-block'

export const plasterStations = [
  { base: B.ParlorStencil, tile: B.PlasterWing, at: [-7, 2, 1], name: 'Stubenschablone' },
  { base: B.PassageStencil, tile: B.PlasterSun, at: [6, 2, 0], name: 'Sulèrschablone' },
  { base: B.BarnStencil, tile: B.PlasterComb, at: [0, 2, -7], name: 'Scheunenschablone' },
] as const
export const plasterSealAt: Vec3 = [-5, 2, 7]
export const facadeTileAt = (index: number): Vec3 => [index - 6, 3, 7]

function relative(from: readonly number[], to: Vec3, facing: number): Vec3 {
  const x = to[0] - from[0], z = to[2] - from[2], [dx, dz] = architectureDirections[facing]
  return [dz * x + dx * z, to[1] - from[1], dz * z - dx * x]
}

/** Hang the stencil from its top pin when inverted and rest its turned handle on the opposite ledge. */
function stencilForm(facing: number, inverted: boolean): BoxParts {
  return [oriented([[.10, 0, .28], [.90, .10, .72]], facing),
    oriented([[.19, .10, .36], [.81, .78, .64]], facing),
    oriented(inverted ? [[.13, .70, .31], [.39, .96, .67]] : [[.61, .12, .31], [.87, .38, .67]], facing)]
}

function stencilState(index: number, facing: number, inverted: boolean) {
  const { base, tile, at } = plasterStations[index]
  return { useReplacement: base + facing + (inverted ? 0 : 4),
    useLinks: [{ offset: relative(at, facadeTileAt(index), facing), from: tile + Number(inverted), to: tile + Number(!inverted) }] }
}

export class PlasterStencil extends DecorativeBlock {
  constructor(private readonly index: number) {
    const { base, name } = plasterStations[index]
    super(base, name + ' · wenden', '#c69361', { category: 'interior', pattern: 'sgraffitoBraid',
      shape: stencilForm(0, false), build: false, drop: B.LarchBoards, ...stencilState(index, 0, false),
      useBlockedNotice: 'Das zugehörige Putzfeld fehlt an der Fassade.' })
  }

  override get stateCount() { return 8 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const facing = offset % 4, inverted = offset >= 4
    const parts = stencilForm(facing, inverted)
    return this.secondaryState(offset, stencilState(this.index, facing, inverted),
      { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

/** Check the complete facade and release the apprentice's box directly below the stamp. */
function proof(facing: number): BlockUseLink[] {
  return [...plasterStations.map(({ tile }, i) => ({
    offset: relative(plasterSealAt, facadeTileAt(i), facing), from: tile, to: tile,
  })), { offset: [0, -1, 0], from: B.Limewash, to: B.Air }]
}

export class PlasterSeal extends DecorativeBlock {
  constructor() {
    super(B.PlasterSeal, 'Prüfstempel der drei Putzsterne', '#cca776', { category: 'ornaments', pattern: 'rosette',
      build: false, drop: B.BronzeMedallion, useReplacement: B.CopperLantern, useLinks: proof(0),
      useBlockedNotice: 'Die Ranke springt an der Naht. Wende die Schablonen in Stube, Sulèr und Scheune, bis die beiden kleinen Sterne unter dem großen stehen.' })
  }

  override get stateCount() { return 4 }
  override stateAt(offset: number): BlockType {
    return offset ? this.secondaryState(offset, { useLinks: proof(offset) }) : this
  }
}
