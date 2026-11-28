import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

const seats = { wood: Block.WoodenSeat, wicker: Block.WickerStool, padded: Block.UpholsteredBench }
const tops = { dining: Block.DiningTable, work: Block.Bench, charts: Block.ChartPlinth }
const counters = { inn: Block.WoodPaneling, market: Block.PaintedCedar, archive: Block.Marble, forge: Block.CutStone }
const objects = { jug: Block.CeramicJug, scale: Block.MarketScale, lamp: Block.PaperLantern, lens: Block.Sunlens }

export function seat(p: PrefabBuilder, { finish }: { finish: keyof typeof seats }) {
  p.cell(0, 0, 0, seats[finish])
}

export function table(p: PrefabBuilder, { kind, length = 1 }: { kind: keyof typeof tops; length?: number }) {
  p.box(0, 0, 0, length - 1, 0, 0, tops[kind])
}

/** Place a dining table with a chair at its right end and optionally one opposite. */
export function diningSet(p: PrefabBuilder, { finish, paired }: { finish: keyof typeof seats; paired?: boolean }) {
  table(p, { kind: 'dining' })
  p.place(seat, [1, 0, 0], { finish })
  if (paired) p.place(seat, [-1, 0, 0], { finish })
}

/** Run a counter along X. Leave its top clear unless the caller selects an object. */
export function counter(p: PrefabBuilder, { length, finish, object }: {
  length: number; finish: keyof typeof counters; object?: keyof typeof objects
}) {
  p.box(0, 0, 0, length - 1, 0, 0, counters[finish])
  if (object) p.cell(Math.floor((length - 1) / 2), 1, 0, objects[object])
}

export function bookcase(p: PrefabBuilder, { width, height }: { width: number; height: number }) {
  p.box(0, 0, 0, width - 1, height - 1, 0, Block.Bookcase)
}

/** A partition occupies a single row and can reserve a full-height or lintelled passage. */
export function partition(p: PrefabBuilder, { width, height, finish, passage }: {
  width: number; height: number; finish: number; passage?: { start: number; width: number; height: number }
}) {
  p.box(0, 0, 0, width - 1, height - 1, 0, finish)
  if (passage && passage.start >= 0 && passage.start < width && passage.width > 0 && passage.height > 0) {
    p.box(passage.start, 0, 0, Math.min(width, passage.start + passage.width) - 1,
      Math.min(height, passage.height) - 1, 0, Block.Air)
  }
}
