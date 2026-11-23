import { Block } from './block-ids'
import { hashAt } from './noise'

const palettes = [
  [Block.DockSandstone, Block.DockMarble, Block.DockMosaic],
  [Block.DockGranite, Block.DockStone, Block.DockCopper],
  [Block.DockRedwood, Block.DockTimber, Block.DockBrass],
  [Block.DockBasalt, Block.DockGranite, Block.DockCopper],
  [Block.DockMarble, Block.DockSandstone, Block.DockMosaic],
] as const

type Put = (x: number, y: number, z: number, id: number) => void
type Palette = typeof palettes[number]
type GateStyle = 'round' | 'gable' | 'torii' | 'towers' | 'arcade'
const styles: readonly GateStyle[] = ['round', 'gable', 'torii', 'towers', 'arcade']

export function harborStyle(seed: number) {
  const choose = (salt: number, count: number) => Math.floor(hashAt(salt, 173, 91, seed) * count)
  return { choose, palette: palettes[choose(4, palettes.length)], gate: styles[choose(5, styles.length)] }
}

/** Build a gate from its spring line up, keeping the middle of every opening high and wide. */
export function harborGate(put: Put, z: number, deck: number, span: number, style: GateStyle, [wall, trim, accent]: Palette) {
  for (const side of [-1, 1]) {
    const x = side * span
    for (let h = 1; h <= 10; h++) put(x, deck + h, z, h === 1 || h === 7 ? trim : wall)
    put(x + side, deck + 1, z, trim)
    if (style === 'towers') {
      for (let dz = -1; dz <= 1; dz++) {
        for (let h = 1; h <= 10; h++) put(x + side, deck + h, z + dz, h === 9 ? accent : wall)
        put(x, deck + 11, z + dz, trim)
        put(x + side, deck + 11, z + dz, trim)
      }
      put(x + side, deck + 12, z - 1, wall)
      put(x + side, deck + 12, z + 1, wall)
      put(x, deck + 12, z, Block.DockTorch)
    }
  }
  if (style === 'towers') return

  for (let x = -span; x <= span; x++) {
    const inset = span - Math.abs(x)
    if (style === 'torii') {
      put(x, deck + 8, z, trim)
      put(x, deck + 10, z, accent)
      put(x, deck + 11, z, wall)
    } else {
      const curve = Math.min(3, Math.floor((inset + 1) * .75))
      const arch = style === 'gable' ? 7 + Math.min(4, inset) : 7 + curve
      put(x, deck + arch, z, trim)
      put(x, deck + arch + 1, z, x === 0 ? accent : wall)
      if (style === 'arcade') {
        put(x, deck + arch, z + 1, trim)
        put(x, deck + arch + 1, z + 1, wall)
      }
    }
  }
  for (const side of [-1, 1]) {
    if (style === 'torii') {
      put(side * (span + 1), deck + 11, z, wall)
      put(side * (span + 1), deck + 12, z, accent)
    }
    put(side * span, deck + 3, z - 1, trim)
    put(side * span, deck + 4, z - 1, Block.DockTorch)
  }
  if (style === 'gable') put(0, deck + 13, z, accent)
}

/** Set a small relief on a pedestal, with the figure facing the sea. */
export function harborStatue(put: Put, x: number, deck: number, z: number, bird: boolean, [wall, , accent]: Palette) {
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) put(x + dx, deck + 1, z + dz, wall)
  }
  const figure = Block.DockMarble
  put(x, deck + 2, z, figure)
  put(x, deck + 3, z, figure)
  if (bird) {
    put(x, deck + 3, z - 1, figure)
    put(x, deck + 3, z + 1, figure)
    put(x, deck + 4, z + 1, figure)
    put(x, deck + 4, z + 2, Block.DockBrass)
    for (const side of [-1, 1]) {
      put(x + side, deck + 3, z - 1, figure)
      put(x + side, deck + 4, z - 1, figure)
    }
  } else {
    put(x, deck + 4, z, accent)
    put(x, deck + 5, z, figure)
    put(x - Math.sign(x), deck + 3, z, figure)
    put(x + Math.sign(x), deck + 4, z, figure)
    put(x + Math.sign(x), deck + 5, z, Block.DockTorch)
  }
}
