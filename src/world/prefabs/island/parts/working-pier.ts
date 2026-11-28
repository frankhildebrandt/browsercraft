import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder } from '../prefab-builder'
import { roof } from './roof'
import { slateGable } from './slate-gable'

/** Support a working deck and set a ladder against the end of its mooring arm. */
export function workingPier(p: IslandPrefab, w: number, l: number, weathered: boolean) {
  const { beam, wood } = p.palette
  const berth = p.appearance('Anleger', ['Mittelsteg', 'Linker Ausleger', 'Rechter Ausleger'])
  const x = berth === 'Linker Ausleger' ? -w : berth === 'Rechter Ausleger' ? w - 1 : 0
  const end = l + p.appearance('Steglänge', [2, 3, 4])
  p.box(-w, 0, -l, w, 0, l, wood)
  p.box(-w, 1, -l, w, 3, l, Block.Air)
  for (const px of [-w, 0, w]) for (const z of [-l, 0, l]) p.post(px, -1, z, beam)
  p.box(x, 0, l + 1, x + 1, 0, end, wood)
  for (const px of [x, x + 1]) p.post(px, 0, end, beam)
  if (weathered) p.cell(x + 1, 0, Math.floor((l + end + 1) / 2), Block.TarredTimber)
  p.lantern(x + 1, 1, end)
  p.workspot('fish', x, end, [x, end + 3], 1)
  const lowest = Math.max(-3, p.ground(x, end + 1) + 1)
  if (lowest <= 0) p.box(x, lowest, end + 1, x, 0, end + 1, Block.OakLadder + (p.rotation + 2) % 4)
}

/** Build a roofed, well-ventilated work bay or add a weatherboard wall on one side. */
export function pierCanopy(p: PrefabBuilder, { halfWidth: w, halfLength: l, wall, steep }: {
  halfWidth: number; halfLength: number; wall: number; steep: boolean
}) {
  const { beam, wood } = p.palette
  for (const x of [-w, w]) for (const z of [-l, l]) p.box(x, 0, z, x, 3, z, beam)
  p.box(-w + 1, 0, -l, w - 1, 2, -l, wood)
  if (wall) p.box(wall * w, 0, -l + 1, wall * w, 2, l - 1, Block.TarredTimber)
  const finish = wall ? Block.BlueSlate : wood
  if (steep) {
    p.place(roof, [0, 3, 0], { halfWidth: w, halfLength: l, slope: .82, surface: finish, gable: wood })
  } else {
    p.place(slateGable, [0, 0, 0], { width: w + 1, length: l + 1, eaves: 3, wall: wood, underlay: wood,
      tile: wall ? Block.SlateRoof : Block.OakRoof, flatCourse: finish })
  }
}

/** Suspend mesh above the planks with optional gaps where a panel was removed. */
export function dryingRack(p: PrefabBuilder, { span, weathered }: { span: number; weathered: boolean }) {
  for (const x of [-span, span]) p.box(x, 0, 0, x, 3, 0, Block.OakFence)
  p.box(1 - span, 3, 0, span - 1, 3, 0, Block.OakHalf)
  const net = Block.DryingNet + p.rotation % 2
  p.box(1 - span, 1, 0, span - 1, 2, 0, net)
  if (weathered && span > 1) p.cell(1 - span, 1, 0, Block.Air)
}
