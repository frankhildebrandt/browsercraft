/** Slot zero holds the per-block lookup. The other fifteen slots repeat independently at block scale. */
export const HIRES_GRID = 4
export const HIRES_PADDING = 1 / 32
export const HIRES_UV_SCALE = 1 / (HIRES_GRID * (1 + 2 * HIRES_PADDING))

export const hiresGutter = (size: number) => Math.max(1, Math.ceil(size * HIRES_PADDING))
export const hiresStride = (size: number) => size + 2 * hiresGutter(size)
export const hiresSide = (size: number) => HIRES_GRID * hiresStride(size)
