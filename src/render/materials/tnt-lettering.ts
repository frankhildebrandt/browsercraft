/** Five-by-five glyphs of the letters printed on a TNT band; `#` marks an inked pixel. */
const glyphs: Readonly<Record<'T' | 'N', readonly string[]>> = {
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
}
const WORD = ['T', 'N', 'T'] as const
const GLYPH_SIZE = 5
const COLUMNS = WORD.length * GLYPH_SIZE + WORD.length - 1

/**
 * Whether the point (`u`, `v`) lies on the ink of the word "TNT" printed centred in the box from `top` to `bottom`
 * (tile coordinates with `v` growing downwards). The letters keep square pixels and leave a margin to both sides.
 */
export function tntInk(u: number, v: number, top: number, bottom: number): boolean {
  const pixel = (bottom - top) / GLYPH_SIZE
  const left = .5 - COLUMNS * pixel / 2
  const column = Math.floor((u - left) / pixel)
  const row = Math.floor((v - top) / pixel)
  if (column < 0 || column >= COLUMNS || row < 0 || row >= GLYPH_SIZE) return false
  const letter = WORD[Math.floor(column / (GLYPH_SIZE + 1))]
  return glyphs[letter][row][column % (GLYPH_SIZE + 1)] === '#'
}
