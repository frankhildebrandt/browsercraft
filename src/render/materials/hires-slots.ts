/** Nonzero values double as atlas slots and lookup bytes. Keep generators out of the main thread. */
export const Hires = {
  Granite: 1, Slate: 2, Marble: 3, Sand: 4, Soil: 5, Snow: 6, Moss: 7,
  Bark: 8, Rings: 9, Planks: 10, Brick: 11, Steel: 12, Copper: 13, Linen: 14, Leather: 15,
} as const

export type HiresSlot = typeof Hires[keyof typeof Hires]
