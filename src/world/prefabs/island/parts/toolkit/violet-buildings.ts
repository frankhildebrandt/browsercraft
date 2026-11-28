import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { violetCitadel, mageSpire } from '../violet-city/spires'
import { placeHall, placePlaza } from '../violet-city/civic'
import { violetBuilding, cornerTurret, dormer } from '../violet-city/district-buildings'
import type { BuildingKind } from '../violet-city/district-buildings'

// The district blueprints use one canonical pane ID on both axes.
function districtFrame(p: PrefabBuilder): Pick<PrefabBuilder, 'box' | 'cell'> {
  return {
    cell: (x, y, z, id) => p.cell(x, y, z, id === Block.VioletAbbeyWindow ? id + p.rotation % 2 : id),
    box(x0, y0, z0, x1, y1, z1, id) {
      const alongZ = x0 === x1 && z0 !== z1
      const block = id === Block.VioletAbbeyWindow ? id + (p.rotation + Number(alongZ)) % 2 : id
      p.box(x0, y0, z0, x1, y1, z1, block)
    },
  }
}

/** Align a glazed street frontage with the wall in the part's local frame. */
export function violetFacade(p: PrefabBuilder, { width, height, stone = Block.Marble, glass = Block.VioletAbbeyWindow }: {
  width: number; height: number; stone?: number; glass?: number
}) {
  p.box(0, 0, 0, width - 1, height - 1, 0, stone)
  for (let y = 1; y + 2 < height; y += 6) {
    for (let x = 1; x + 2 < width; x += 4) p.box(x, y, 0, x + 1, y + 2, 0, glass + p.rotation % 2)
    if (y + 4 < height) p.box(0, y + 4, 0, width - 1, y + 4, 0, Block.DockBrass)
  }
}

export function violetKeep(p: PrefabBuilder, { radius, tower }: { radius: number; tower: 'Niedrig' | 'Hoch' | 'Zwilling' }) {
  violetCitadel(p, radius, tower)
}

export function violetTower(p: PrefabBuilder, { radius, height, rise }: { radius: number; height: number; rise: number }) {
  mageSpire(p, 0, 0, 0, radius, height, rise)
}

export function violetStreetHouse(p: PrefabBuilder, options: { size: number; kind: BuildingKind; variant?: number }) {
  violetBuilding({ ...districtFrame(p), ladder: Block.OakLadder + p.rotation,
    rearBed: (x, y, z) => p.bed(x, y, z, 0) }, options)
}

export function violetHall(p: PrefabBuilder, { width, depth, height, wall = Block.VioletTuff }: {
  width: number; depth: number; height: number; wall?: number
}) {
  placeHall(districtFrame(p), 0, 0, width, depth, height, wall)
}

export function violetPlaza(p: PrefabBuilder, { span, wall = Block.VioletTuff }: { span: number; wall?: number }) {
  placePlaza(p, 0, 0, span, wall)
}

export function violetDormer(p: PrefabBuilder) { dormer(districtFrame(p), 0, -2) }

export function violetCornerTurret(p: PrefabBuilder, { eaves }: { eaves: number }) { cornerTurret(districtFrame(p), 0, 0, eaves) }
