import { dyes } from './catalog'

export const baseClothingOptions = {
  shirt: [['Standard', 0x4b4547], ...dyes],
  trousers: [['Standard', 0x3c3946], ...dyes],
} as const

export interface BaseClothing {
  shirt: number
  trousers: number
}

/** Resolve the selected dye swatches for the garments worn beneath equipment. */
export function baseClothingColors({ baseClothing: { shirt, trousers } }: { baseClothing: BaseClothing }) {
  return { shirt: baseClothingOptions.shirt[shirt][1], trousers: baseClothingOptions.trousers[trousers][1] }
}
