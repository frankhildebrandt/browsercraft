import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabBuilder } from '../../prefab-builder'
import type { RegionalShape } from './design'

type Ruin = 'Dreitor' | 'Tanggang' | 'Schilfdach' | 'Schwelle' | 'Mondkranz' | 'Muschelbank' | 'Korallenwall'

/** Broken side walls leave a continuous swim lane from the front to the far gateway. */
export function reef(ruin: Ruin): RegionalShape {
  return (p, { accent, furnishing }) => {
    const { width, length: l, palette: { stone } } = p
    const layout = p.appearance('Überflutete Anlage', ['Doppelbogen', 'Seitentor', 'Offener Hof'])
    const half = width - 1
    p.describe('Riff', ruin)
    for (const z of [-l, 0, l]) {
      for (const x of [-half, half]) p.post(x, 0, z, stone)
      p.box(-half, 0, z, half, 0, z, accent)
    }
    for (const x of [-half, half]) p.box(x, 0, -l, x, 0, l, stone)
    p.place(swimGate, [0, 0, -l], { half, accent })
    if (layout === 'Doppelbogen' || ruin === 'Dreitor') p.place(swimGate, [0, 0, l], { half, accent })
    if (layout === 'Seitentor') p.place(swimGate, [-half, 0, 0], { half: 2, accent }, 1)
    if (ruin === 'Dreitor') p.place(swimGate, [0, 0, 0], { half, accent })
    if (ruin === 'Schwelle') {
      p.box(-half, 0, -1, half, 0, 1, accent)
      p.box(-half, 1, 0, -1, 1, 0, stone)
    }
    if (ruin === 'Mondkranz') {
      for (const z of [-1, 1]) p.box(-half, 3, z, half, 3, z, accent)
      for (const x of [-half, half]) p.box(x, 3, -1, x, 3, 1, stone)
    }
    for (const side of [-1, 1]) flank(p, ruin, side * half, furnishing)
  }
}

function flank(p: IslandPrefab, ruin: Ruin, x: number, coral: number) {
  const { length: l, palette: { stone } } = p
  if (ruin === 'Mondkranz' || ruin === 'Schilfdach') p.box(x, 1, 0, x, 3, 0, stone)
  if (ruin === 'Schilfdach') {
    p.box(x, 3, -l, x, 3, 1, stone)
    for (let z = -l; z <= 1; z += 2) p.box(x, 4, z, 0, 4, z, p.palette.wood)
  }
  if (ruin === 'Tanggang') {
    for (let z = 1 - l; z < l; z += 2) {
      if (x < 0 && Math.abs(z) === 2) continue
      if (z !== 0) p.box(x, 1, z, x, Math.abs(z), z, stone)
      p.cell(x, 1 + Math.abs(z), z, coral)
    }
    return
  }
  if (ruin === 'Muschelbank' || ruin === 'Korallenwall') {
    const edge = x + Math.sign(x)
    p.box(edge, 0, 1 - l, edge, 0, l - 1, stone)
    for (let z = 1 - l; z < l; z++) {
      const height = ruin === 'Muschelbank' ? Number(z % 2 === 0) : l - Math.abs(z)
      if (height) p.box(edge, 1, z, edge, height, z, stone)
      p.cell(edge, height + 1, z, z === 0 ? Block.ShellRelief : coral)
    }
  }
  for (const z of [-1, 1]) p.cell(x, 1, z, coral)
}

function swimGate(p: PrefabBuilder, { half, accent }: { half: number; accent: number }) {
  for (const x of [-half, half]) p.post(x, 2, 0, p.palette.stone)
  p.box(-half, 3, 0, half, 3, 0, accent)
  p.box(-1, 4, 0, 1, 4, 0, p.palette.stone)
}
