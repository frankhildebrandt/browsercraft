import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export type Roof = 'Giebel' | 'Tonne' | 'Pult' | 'Doppelgiebel' | 'Walm' | 'Flachdach'

export interface Cover {
  width: number
  length: number
  eaves: number
  rise: number
  tile: number
  form?: Roof
}

/** Use the same profile to close gable walls, seat chimneys and span the rafters. */
export function roofHeight({ width: w, length, eaves, rise, form }: Cover, x: number, z: number) {
  const edge = w - Math.abs(x)
  let depth = edge
  if (form === 'Tonne') depth = Math.sqrt(edge * (w + Math.abs(x))) * .8
  if (form === 'Pult') depth = (w + x) / 2
  if (form === 'Doppelgiebel') depth = Math.min(edge, Math.abs(x)) * 1.5
  if (form === 'Walm') depth = Math.min(edge, length - Math.abs(z))
  if (form === 'Flachdach') depth = 0
  return eaves + Math.floor(depth * rise)
}

function pitch(tile: number) {
  switch (tile) {
    case Block.BlueSlate:
    case Block.SlateAshlar:
    case Block.SnowyGranite: return Block.SlateRoof
    case Block.GraphiteClinker:
    case Block.BasaltBricks: return Block.BasaltRoof
    case Block.RedwoodBoards:
    case Block.CedarBoards: return Block.CedarRoof
    case Block.BirchBoards:
    case Block.WoodPaneling: return Block.ShinglePitch
    case Block.BambooSlats:
    case Block.MangroveBoards: return Block.ThatchPitch
    case Block.ClayRoofTile:
    case Block.Terracotta:
    case Block.RedClay: return Block.ClayRoof
    case Block.IvoryTile: return Block.MarbleRoofPitch
    case Block.CopperPanel: return Block.CopperPitch
    case Block.OxidizedCopper:
    case Block.StormCopper:
    case Block.GreenCeramic: return Block.CopperRoof
    case Block.TinPlate: return Block.SheetPitch
    case Block.TarredTimber: return Block.LarchRoof
    default: return undefined
  }
}

/** Close the gaps beneath each course and fit its slope towards the higher neighbour. */
export function regionalRoof(p: PrefabBuilder, cover: Cover) {
  const { width, length, tile, form } = cover
  const wedge = pitch(tile)
  const hip = form === 'Walm'
  const run = hip ? 1 : length * 2 + 1
  for (let x = -width; x <= width; x++) {
    for (let z = -length; z <= length; z += run) {
      const end = z + run - 1
      const y = roofHeight(cover, x, z)
      const left = x > -width ? roofHeight(cover, x - 1, z) : y
      const right = x < width ? roofHeight(cover, x + 1, z) : y
      const back = hip && z > -length ? roofHeight(cover, x, z - 1) : y
      const front = hip && z < length ? roofHeight(cover, x, z + 1) : y
      p.box(x, Math.min(y, left, right, back, front), z, x, y, end, tile)
      if (!wedge) continue
      const side = left > y ? 1 : right > y ? 3 : back > y ? 2 : front > y ? 0 : -1
      if (side >= 0) p.box(x, y + 1, z, x, y + 1, end, wedge + (p.rotation + side) % 4)
      if (hip && side < 0 && roofHeight(cover, x - Math.sign(x), z - Math.sign(z)) > y) {
        const corner = x < 0 ? (z < 0 ? 0 : 3) : (z < 0 ? 1 : 2)
        p.cell(x, y + 1, z, Block.SlateHipToe + (p.rotation + corner) % 4)
      }
      if (form === 'Giebel' && x === 0 && wedge === Block.SlateRoof) {
        p.box(0, y + 1, z, 0, y + 1, end, Block.SlateRidge + (p.rotation + 1) % 4)
      }
    }
  }
}
