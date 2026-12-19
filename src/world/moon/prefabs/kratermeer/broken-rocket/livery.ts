import { Block as B } from '../../../../block-ids'

const WHITE = B.WhiteStrake
/** Unlike the red hull plate of the ships, this one carries its neighbours, so the paint holds the white skin. */
export const RED = B.OxbloodPanel

/** Paint by distance from the torn end and quarter of the circumference. */
type Livery = (along: number, quarter: number) => number

export const liveries = {
  Ringe: along => along % 6 < 2 ? RED : WHITE,
  Schachbrett: (along, quarter) => (Math.floor(along / 3.5) + quarter) % 2 ? RED : WHITE,
  Streifen: (_, quarter) => quarter % 2 ? RED : WHITE,
} satisfies Record<string, Livery>
