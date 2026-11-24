import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { arch } from '../arch'
import { domeRoof } from '../dome-roof'
import { slateGable } from '../slate-gable'

interface ExchangeHall {
  radius: number
  height: number
  glass: number
  brick: number
  copper: number
  patch?: (x: number, z: number) => boolean
}

/** Build a four-sided exchange hall with a glazed drum and a ribbed dome. */
export function exchangeHall(p: PrefabBuilder, { radius, height, glass, brick, copper, patch }: ExchangeHall) {
  p.box(-radius, 0, -radius, radius, 0, radius, Block.GardenPaving)
  for (const side of [-1, 1]) {
    p.place(arch, [0, 0, side * radius], { halfWidth: radius, height: 3, material: brick })
    p.place(arch, [side * radius, 0, 0], { halfWidth: radius, height: 3, material: brick }, 1)
    p.box(-radius, 5, side * radius, radius, 5, side * radius, Block.TideMosaic)
    p.box(side * radius, 5, -radius, side * radius, 5, radius, Block.TideMosaic)
    p.box(-radius + 1, 6, side * radius, radius - 1, 6, side * radius, glass + p.rotation % 2)
    p.box(side * radius, 6, -radius + 1, side * radius, 6, radius - 1, glass + (p.rotation + 1) % 2)
    for (const z of [-radius, radius]) p.box(side * radius, 1, z, side * radius, 7, z, copper)
  }
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (x * x + z * z > radius * radius) p.cell(x, 7, z, brick)
  }
  p.place(domeRoof, [0, 7, 0], { radius, rise: height, surface: copper, rib: brick,
    weathering: patch && { block: Block.OxidizedCopper, sample: patch } })
  p.cell(0, 8 + height, 0, Block.BronzeMedallion)
  p.cell(0, 9 + height, 0, Block.QuartzLantern)
  for (const z of [-2, 2]) {
    p.box(-radius + 1, 6, z, radius - 1, 6, z, brick)
    for (const x of [-2, 2]) {
      p.box(x, 4, z, x, 5, z, Block.CopperFence)
      p.cell(x, 3, z, Block.CopperLantern)
    }
  }
  p.cell(2, 0, 0, Block.CopperPanel)
  p.cell(2, 1, 0, Block.MarketScale)
  p.cell(-2, 1, 0, Block.ChartPlinth)
  p.cell(-2, 2, 0, Block.Sunlens)
}

/** Connect a gate to the exchange with a roof and a rhythm of open brick arches. */
export function marketArcade(p: PrefabBuilder, { roof, brick, breach }: { roof: number; brick: number; breach: boolean }) {
  for (const z of [-3, 0, 3]) p.place(arch, [0, 0, z], { halfWidth: 3, height: 3, material: brick })
  p.place(slateGable, [0, 0, 0], { width: 3, length: 3, eaves: 5, wall: brick, underlay: brick, tile: roof, breach })
  for (const x of [-2, 2]) for (const z of [-3, 3]) {
    p.cell(x, 1, z, Block.TideMosaic)
    p.cell(x, 2, z, Block.CopperLantern)
  }
}
